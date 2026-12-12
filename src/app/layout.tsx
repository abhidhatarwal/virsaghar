import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans, Noto_Sans_Gurmukhi } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from "@/lib/settings";
import { ensureSeeded } from "@/lib/seed";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { SearchOverlay } from "@/components/SearchOverlay";
import { QuickViewModal } from "@/components/QuickViewModal";
import { SizeGuideModal } from "@/components/SizeGuideModal";
import { WhatsAppFloating } from "@/components/WhatsAppFloating";
import { CookieConsent } from "@/components/CookieConsent";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const notoGurmukhi = Noto_Sans_Gurmukhi({
  subsets: ["gurmukhi"],
  weight: ["400", "500", "600"],
  variable: "--font-gurmukhi",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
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
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "VIRSA GHAR",
    title: "VIRSA GHAR — A Legacy in Every Step",
    description:
      "Premium Punjabi juttis celebrating cultural heritage and timeless footwear aesthetics.",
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
    <html
      lang="en"
      className={`${cormorant.variable} ${dmSans.variable} ${notoGurmukhi.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-ivory text-charcoal antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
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
        </StoreProvider>
      </body>
    </html>
  );
}
