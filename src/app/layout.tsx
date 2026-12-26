import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from "@/lib/settings";
import { safeJsonLdStringify } from "@/lib/sanitize";
import { ensureSeeded } from "@/lib/seed";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { SearchOverlay } from "@/components/SearchOverlay";
import { QuickViewModal } from "@/components/QuickViewModal";
import { SizeGuideModal } from "@/components/SizeGuideModal";
import { WhatsAppFloating } from "@/components/WhatsAppFloating";
import { CookieConsent } from "@/components/CookieConsent";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";

export const viewport: Viewport = {
  themeColor: "#842632",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  applicationName: "VIRSA GHAR",
  title: {
    default: "VIRSA GHAR (ਵਿਰਸਾ ਘਰ) — A Legacy in Every Step | Premium Punjabi Juttis",
    template: "%s | VIRSA GHAR",
  },
  description:
    "Discover heritage-inspired Punjabi juttis & traditional footwear rooted in Bareta, Mansa, Punjab. Phulkari, embroidered, wedding and everyday juttis by VIRSA GHAR.",
  keywords: [
    "Punjabi jutti online",
    "Traditional Punjabi jutti",
    "Phulkari jutti",
    "Punjabi wedding jutti",
    "Embroidered jutti for women",
    "Designer Punjabi footwear",
    "Traditional jutti from Punjab",
    "Virsa Ghar",
  ],
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/icon-192-transparent.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: [{ url: "/favicon.ico" }],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "VIRSA GHAR",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "VIRSA GHAR",
    title: "VIRSA GHAR — A Legacy in Every Step",
    description:
      "Premium Punjabi juttis celebrating cultural heritage and timeless footwear aesthetics.",
    images: ["/icons/icon-512.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let settings = DEFAULT_SITE_SETTINGS;
  try {
    await ensureSeeded();
    settings = await getSiteSettings();
  } catch (err) {
    console.warn("RootLayout DB fallback during build/startup:", err);
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.brand_name,
    alternateName: settings.brand_name_punjabi,
    url: siteUrl,
    logo: `${siteUrl}${settings.logo_url}`,
    description:
      "Premium Punjabi Juttis & Traditional Footwear inspired by Bareta village, Mansa, Punjab.",
    sameAs: [settings.instagram_url],
    contactPoint: {
      "@type": "ContactPoint",
      email: settings.support_email,
      contactType: "customer service",
      areaServed: "IN",
    },
  };

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=DM+Sans:wght@400;500;600;700&family=Noto+Sans+Gurmukhi:wght@400;500;600&display=swap"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-ivory text-charcoal antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(orgJsonLd) }}
        />
        <StoreProvider initialSettings={settings}>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <SearchOverlay />
          <QuickViewModal />
          <SizeGuideModal />
          <WhatsAppFloating />
          <CookieConsent />
          <AnalyticsTracker />
        </StoreProvider>
      </body>
    </html>
  );
}
