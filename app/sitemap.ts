import { MetadataRoute } from 'next';
import { createClient } from '@/utils/supabase/server';
import locationsData from '../data/locations.json';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = await createClient();
  // Canonical host is www, and next-intl always prefixes the locale, so the
  // canonical URL of every page is https://www.rotabiletiket.com/tr/...
  // The previous value (https://rotabiletiket.com) made every sitemap entry
  // redirect twice (apex -> www -> /tr) before reaching a 200.
  const baseUrl = 'https://www.rotabiletiket.com/tr';

  // Static Routes
  const routes = [
    '',
    '/urunler',
    '/hakkimizda',
    '/iletisim',
    '/sektorel-cozumler',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date().toISOString(),
    changeFrequency: 'weekly' as const,
    priority: 1,
  }));

  // Dynamic: Products
  const { data: products } = await supabase.from('products').select('slug, updated_at, categories(slug)').not('category_id', 'is', null);
  const productRoutes = products?.map((product: any) => ({
    url: `${baseUrl}/urunler/${product.categories?.slug}/${product.slug}`,
    lastModified: product.updated_at || new Date().toISOString(),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  })) || [];

  // Dynamic: Categories
  const { data: categories } = await supabase.from('categories').select('slug');
  const categoryRoutes = categories?.map((category: any) => ({
    url: `${baseUrl}/urunler/${category.slug}`,
    lastModified: new Date().toISOString(),
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  })) || [];

  // Dynamic: Sectors
  const { data: sectors } = await supabase.from('sectors').select('slug');
  const sectorRoutes = sectors?.map((sector: any) => ({
    url: `${baseUrl}/sektorel-cozumler/${sector.slug}`,
    lastModified: new Date().toISOString(),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  })) || [];

  // Dynamic: Articles (Knowledge Base)
  const { data: articles } = await supabase.from('articles').select('slug, updated_at');
  const articleRoutes = articles?.map((article: any) => ({
    url: `${baseUrl}/bilgi-bankasi/${article.slug}`,
    lastModified: article.updated_at || new Date().toISOString(),
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  })) || [];

  // Static: Knowledge Base & Legal
  const extraRoutes = [
    '/bilgi-bankasi',
    '/kullanici-sozlesmesi',
    '/gizlilik',
    '/kvkk'
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date().toISOString(),
    changeFrequency: 'monthly' as const,
    priority: 0.5,
  }));

  // Dynamic: Locations
  const locationRoutes = locationsData.map((loc: any) => ({
    url: `${baseUrl}/${loc.slug}-etiket`,
    lastModified: new Date().toISOString(),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  return [...routes, ...extraRoutes, ...categoryRoutes, ...productRoutes, ...sectorRoutes, ...articleRoutes, ...locationRoutes];
}
