import { Navbar } from '@/components/layout/Navbar';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Link } from '@/src/i18n/routing'; // Use localized Link
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { Check, Phone, Mail } from 'lucide-react';
import { getLocalizedProduct } from '@/utils/supabase/queries';
import { getLocale, getTranslations } from 'next-intl/server';
import { ProductCTA } from '@/components/product/ProductCTA';
import { ProductDurability, ProductDocuments, ProductFAQ } from '@/components/product/ProductExtras';

export const revalidate = 3600;

// Bazi urunlerde seo_description / description_html alani veri tarafinda
// "Icerik Bulunamadi" yer tutucusu ile kayitli. Bu metin meta description
// olarak basiliyordu; ~130 urun sayfasi ayni, bilgi tasimayan aciklamayi
// paylasiyordu. Yer tutucuyu bos kabul edip urunun kendi basligi ve
// kategorisinden sayfa bazli benzersiz bir aciklama uretiyoruz.
const DESCRIPTION_PLACEHOLDERS = ['icerik bulunamadi', 'urun bulunamadi'];

// Yer tutucu karsilastirmasi icin Turkce karakterleri ASCII'ye katlar.
// Katlama kucuk harfe cevirmeden ONCE yapilir: 'I'.toLowerCase() JS'de
// i + U+0307 (birlesen nokta) uretir ve sonradan katlama kaciriyordu.
function foldTr(value: string) {
    return value
        .replace(/[\u0130\u0131\u00EF]/g, 'i')
        .replace(/[\u00E7\u00C7]/g, 'c')
        .replace(/[\u011F\u011E]/g, 'g')
        .replace(/[\u00F6\u00D6]/g, 'o')
        .replace(/[\u015F\u015E]/g, 's')
        .replace(/[\u00FC\u00DC]/g, 'u')
        .toLowerCase()
        .replace(/\u0307/g, '');
}

function cleanMetaText(value?: string | null) {
    const text = (value ?? '')
        .replace(/<[^>]*>?/gm, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!text) return '';
    return DESCRIPTION_PLACEHOLDERS.includes(foldTr(text)) ? '' : text;
}

function buildProductDescription(product: any) {
    const seo = cleanMetaText(product?.seo_description);
    if (seo) return seo.substring(0, 160);

    const body = cleanMetaText(product?.description_html);
    if (body) return body.substring(0, 160);

    const title = cleanMetaText(product?.title);
    const tail = 'Rotabil Etiket \u00FCr\u00FCn sayfas\u0131: teknik \u00F6zellikler, stok durumu ve fiyat teklifi i\u00E7in bizimle ileti\u015Fime ge\u00E7in.';
    if (!title) return tail;

    const category = cleanMetaText(product?.category?.title);
    const subject = category ? `${title} \u2013 ${category} kategorisi` : title;
    return `${subject}. ${tail}`.substring(0, 300);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const locale = await getLocale();

    // Fetch localized product
    const product = await getLocalizedProduct(slug, locale);

    if (!product) return {
        title: 'Ürün Bulunamadı | Rotabil Etiket',
        description: 'Aradığınız ürün bulunamadı.'
    };

    return {
        title: product.seo_title || `${product.title} | Rotabil Etiket`,
        description: buildProductDescription(product),
        keywords: product.keywords || ''
    }
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string, category: string }> }) {
    const { slug, category } = await params;
    const locale = await getLocale();
    const tNav = await getTranslations('Navigation');
    const tProducts = await getTranslations('Products');

    const product = await getLocalizedProduct(slug, locale);

    if (!product) notFound();

    // Sort images (primary first)
    const images = product.images?.sort((a: any, b: any) => (b.is_primary ? 1 : -1)) || [];
    // Helper for image URLs
    const getImageUrl = (path: string) => {
        if (!path) return '/placeholder-product.jpg';
        if (path.startsWith('/') || path.startsWith('http')) return path;
        return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/${path}`;
    };

    const mainImage = images.length > 0
        ? getImageUrl(images[0].storage_path)
        : '/placeholder-product.jpg';

    // JSON-LD Structured Data
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.seo_title || product.title,
        image: mainImage,
        description: buildProductDescription(product),
        brand: {
            '@type': 'Brand',
            name: 'Rotabil Etiket',
        },
        offers: {
            '@type': 'Offer',
            url: `https://www.rotabiletiket.com/${locale}/urunler/${category}/${product.slug}`, // Update URL to include locale
            priceCurrency: 'TRY',
            price: '0.00',
            availability: 'https://schema.org/InStock',
            priceValidUntil: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
            hasMerchantReturnPolicy: {
                '@type': 'MerchantReturnPolicy',
                applicableCountry: 'TR',
                returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                merchantReturnDays: 14,
                returnMethod: 'https://schema.org/ReturnAtKiosk',
                returnFees: 'https://schema.org/FreeReturn'
            },
            shippingDetails: {
                '@type': 'OfferShippingDetails',
                shippingRate: {
                    '@type': 'MonetaryAmount',
                    value: '0',
                    currency: 'TRY'
                },
                shippingDestination: {
                    '@type': 'DefinedRegion',
                    addressCountry: 'TR'
                },
                deliveryTime: {
                    '@type': 'ShippingDeliveryTime',
                    handlingTime: {
                        '@type': 'QuantitativeValue',
                        minValue: 1,
                        maxValue: 3,
                        unitCode: 'd'
                    },
                    transitTime: {
                        '@type': 'QuantitativeValue',
                        minValue: 1,
                        maxValue: 5,
                        unitCode: 'd'
                    }
                }
            }
        },
    };

    const breadcrumbSchema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
            {
                '@type': 'ListItem',
                position: 1,
                name: tNav('home'),
                item: `https://www.rotabiletiket.com/${locale}`
            },
            {
                '@type': 'ListItem',
                position: 2,
                name: tNav('products'),
                item: `https://www.rotabiletiket.com/${locale}/urunler`
            },
            {
                '@type': 'ListItem',
                position: 3,
                name: product.categories?.title || category,
                item: `https://www.rotabiletiket.com/${locale}/urunler/${category}`
            },
            {
                '@type': 'ListItem',
                position: 4,
                name: product.title,
                item: `https://www.rotabiletiket.com/${locale}/urunler/${category}/${product.slug}`
            }
        ]
    };

    return (
        <main className="min-h-screen bg-white">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
            />

            <div className="container px-4 md:px-6 py-12">
                {/* Breadcrumb */}
                <Breadcrumb items={[
                    { label: tNav('home'), href: `/${locale}` },
                    { label: tNav('products'), href: `/${locale}/urunler` },
                    { label: product.categories?.title || category, href: `/${locale}/urunler/${category}` },
                    { label: product.title }
                ]} />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    {/* Gallery */}
                    <div className="space-y-4">
                        <div className="relative aspect-square bg-slate-50 rounded-2xl overflow-hidden border">
                            <Image
                                src={mainImage}
                                alt={product.title}
                                fill
                                className="object-contain p-8"
                                priority
                            />
                        </div>
                        {images.length > 1 && (
                            <div className="grid grid-cols-4 gap-4">
                                {images.slice(1).map((img: any) => (
                                    <div key={img.id} className="relative aspect-square bg-slate-50 rounded-lg border overflow-hidden cursor-pointer hover:border-blue-500">
                                        <Image
                                            src={getImageUrl(img.storage_path)}
                                            alt="Product Thumbnail"
                                            fill
                                            className="object-contain p-2"
                                        />
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Product Video */}
                        {product.video_url && (
                            <div className="aspect-video rounded-2xl overflow-hidden shadow-lg bg-black border border-slate-200 mt-6">
                                <video 
                                    src={product.video_url} 
                                    className="w-full h-full object-cover" 
                                    controls 
                                    autoPlay 
                                    muted 
                                    loop 
                                />
                            </div>
                        )}
                    </div>

                    {/* Info */}
                    <div>
                        <h1 className="text-3xl lg:text-4xl font-bold text-slate-900 mb-6 leading-tight">
                            {product.title}
                        </h1>

                        <div className="prose prose-slate max-w-none mb-8 text-slate-600 space-y-4">
                            <div dangerouslySetInnerHTML={{ __html: product.description_html }} />
                        </div>
                        <ProductCTA productName={product.title} />

                        {/* Specs Table */}
                        {Object.keys(product.specs || {}).length > 0 && (
                            <div className="bg-slate-50 rounded-xl p-6 mb-8 border">
                                <h3 className="font-semibold text-slate-900 mb-4">{tProducts('details')}</h3>
                                <div className="space-y-3">
                                    {Object.entries(product.specs).map(([key, val]: [string, any]) => (
                                        <div key={key} className="flex border-b border-slate-200 pb-2 last:border-0 last:pb-0">
                                            <span className="font-medium text-slate-700 w-1/3 text-sm">{key}</span>
                                            <span className="text-slate-600 text-sm flex-1">{val}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <ProductDurability durability={product.durability} />
                        <ProductDocuments documents={product.documents} />
                        <ProductFAQ faqs={product.faqs} />

                    </div>
                </div>
            </div>
        </main>
    );
}
