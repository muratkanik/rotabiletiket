import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '../globals.css';
import { SEOScripts, SEOBodyScripts } from '@/components/layout/SEOScripts';
import { OrganizationSchema } from '@/components/layout/OrganizationSchema';
import { getSiteSettings } from '@/lib/settings';
import { Footer } from '@/components/layout/Footer';
import AnalyticsTracker from '@/components/AnalyticsTracker';
import { Toaster } from 'sonner';
import { NextIntlClientProvider } from 'next-intl';
import CookieBanner from '@/components/layout/CookieBanner';
import { Navbar } from '@/components/layout/Navbar';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/src/i18n/routing';
import { WhatsAppButton } from '@/components/layout/WhatsAppButton';

const inter = Inter({ subsets: ['latin'] });

// Locale-specific home-page metadata.
// Taken verbatim from the hero heading/subheading already published on each
// locale's home page, so /en, /de, /fr and /ar no longer inherit the Turkish
// global_seo title and description (duplicate metadata across the hreflang set).
const LOCALE_SEO: Record<string, { title: string; description: string }> = {
  en: {
    title: 'Rotabil Etiket | Direct from Manufacturer Label & Ribbon Solutions',
    description:
      'No middlemen, no commission. Reach directly to label and barcode products produced in our factory in Istanbul with our 20 years of experience.',
  },
  de: {
    title: 'Rotabil Etiket | Direkt vom Hersteller Etiketten & Farbband Lösungen',
    description:
      'Keine Zwischenhändler, keine Provision. Erreichen Sie direkt Etiketten- und Barcode-Produkte, die in unserer Fabrik in Istanbul mit 20 Jahren Erfahrung hergestellt werden.',
  },
  fr: {
    title: 'Rotabil Etiket | Directement du Fabricant Solutions Étiquettes & Rubans',
    description:
      "Pas d'intermédiaires, pas de commission. Accédez directement aux produits d'étiquetage et de code-barres fabriqués dans notre usine d'Istanbul avec nos 20 ans d'expérience.",
  },
  ar: {
    title: 'Rotabil Etiket | حلول الملصقات والشرائط مباشرة من الشركة المصنعة',
    description:
      'لا وسطاء، لا عمولة. احصل مباشرة على منتجات الملصقات والباركود المنتجة في مصنعنا في إسطنبول بخبرة 20 عامًا.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const localeSeo = LOCALE_SEO[locale];
  const seo = await getSiteSettings('global_seo');
  return {
    // Canonical host. Required so that the relative `canonical` below and the
    // hreflang entries resolve to absolute URLs on the www domain.
    metadataBase: new URL('https://www.rotabiletiket.com'),
    title: localeSeo?.title || seo?.default_title || 'Rotabil Etiket | Endüstriyel Barkod ve Etiket Çözümleri',
    description: localeSeo?.description || seo?.default_description || 'Yüksek kaliteli etiket üretimi, barkod yazıcılar ve ribon çözümleri. Endüstriyel ihtiyaçlarınız için profesyonel çözüm ortağınız.',
    openGraph: {
      images: [seo?.og_image_url || '/logo.png']
    },
    alternates: {
      // './' resolves to the current route, so every page gets its own
      // canonical instead of all pages pointing at the home page.
      canonical: './',
      languages: {
        'x-default': '/',
        'tr': '/tr',
        'en': '/en',
        'de': '/de',
        'fr': '/fr',
        'ar': '/ar'
      }
    },
    icons: {
      icon: '/icon.png',
      shortcut: '/icon.png',
      apple: '/icon.png',
    }
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Ensure that the incoming `locale` is valid
  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  // Enable static rendering
  setRequestLocale(locale);

  // Providing all messages to the client
  // side is the easiest way to get started
  const messages = await getMessages();

  // Fetch contact info for WhatsApp
  const contactInfo = await getSiteSettings('contact_info');
  const whatsappNumber = contactInfo?.whatsapp || '+90 555 965 89 18';

  return (
    <html lang={locale}>
      <head>
        <OrganizationSchema />
        <SEOScripts />
      </head>
      <body className={`${inter.className} antialiased overflow-x-hidden`}>
        <SEOBodyScripts />
        <NextIntlClientProvider messages={messages}>
          <AnalyticsTracker />
          <Navbar />
          {children}
          <Footer locale={locale} />
          <CookieBanner locale={locale} />
          <WhatsAppButton phoneNumber={whatsappNumber} />
          <Toaster />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
