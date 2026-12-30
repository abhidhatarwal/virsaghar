import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getSiteSettings } from "@/lib/settings";
import {
  getApprovedReviewsForHome,
  getCategories,
  getCollections,
  queryProducts,
} from "@/lib/catalog";
import { ProductCard } from "@/components/ProductCard";
import {
  NewsletterSection,
  ReviewsSection,
} from "@/components/HomeClientSections";
import { ParallaxImage, Reveal } from "@/components/ScrollMotion";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getSiteSettings();
  const categories = await getCategories();
  const occasions = await getCollections("occasion");
  const { products: bestsellersRaw } = await queryProducts({
    bestsellerOnly: true,
    limit: 4,
    sort: "bestselling",
  });
  const bestsellers =
    bestsellersRaw.length > 0
      ? bestsellersRaw
      : (await queryProducts({ limit: 4, sort: "newest" })).products;
  const reviews = await getApprovedReviewsForHome(6);
  const hs = settings.homepage_sections;

  const marqueeItems = [
    settings.brand_name,
    settings.brand_name_punjabi,
    settings.tagline,
    "Phulkari",
    "Tilla & Zari",
    "Bridal Edits",
    "Punjab",
  ];

  return (
    <div>
      {/* C. Hero Section — Full-Bleed Background Photo with High-Contrast Editorial Overlay */}
      <section data-section="Hero Banner" className="relative min-h-[66vh] sm:min-h-[74vh] lg:min-h-[82vh] flex items-end sm:items-center overflow-hidden border-b border-gold/40 bg-charcoal">
        <img
          src={settings.hero.image_url}
          alt="VIRSA GHAR traditional Punjabi juttis editorial showcase"
          className="animate-hero-image absolute inset-0 w-full h-full object-cover object-[68%_60%] sm:object-[60%_center]"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(to_top,rgba(16,12,9,0.94)_0%,rgba(16,12,9,0.78)_48%,rgba(16,12,9,0.22)_82%,rgba(16,12,9,0.08)_100%)] sm:bg-[linear-gradient(90deg,rgba(16,12,9,0.93)_0%,rgba(16,12,9,0.82)_32%,rgba(16,12,9,0.44)_52%,rgba(16,12,9,0.04)_76%)] pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-24 pb-9 sm:py-16">
          <div className="max-w-[440px] space-y-3 sm:space-y-4 text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.7)]">
            <h1 className="animate-hero-rise editorial-heading text-3xl sm:text-5xl xl:text-[54px] font-medium tracking-[0.02em] text-white leading-[1.06]">
              {settings.hero.heading}
            </h1>

            <p className="animate-hero-rise-delay-1 editorial-heading italic text-xl sm:text-2xl lg:text-[26px] font-medium text-[#F5DFB5] leading-snug">
              {settings.hero.subtitle}
            </p>

            <p className="animate-hero-rise-delay-2 text-xs sm:text-[15px] text-[#FAF6EE] leading-relaxed">
              {settings.hero.description}
            </p>

            <div className="animate-hero-rise-delay-3 pt-2 flex flex-wrap items-center gap-3 sm:gap-4 [text-shadow:none]">
              <Link
                href={settings.hero.primary_cta_href}
                className="px-6 py-3 sm:px-7 sm:py-3.5 bg-ivory text-charcoal hover:bg-gold-light transition-all duration-200 hover:-translate-y-0.5 text-[11px] sm:text-xs uppercase tracking-[0.2em] font-semibold shadow-md"
              >
                {settings.hero.primary_cta_label}
              </Link>
              <Link
                href={settings.hero.secondary_cta_href}
                className="inline-flex items-center gap-1.5 px-5 py-3 sm:py-3.5 border border-white/55 bg-black/40 backdrop-blur-xs text-[11px] sm:text-xs uppercase tracking-[0.18em] font-medium text-white hover:bg-white hover:text-charcoal transition-colors"
              >
                <span>{settings.hero.secondary_cta_label}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Non-Stop Heritage Marquee */}
      <div
        className="bg-parchment border-b border-charcoal/12 overflow-hidden py-2.5 select-none"
        aria-hidden="true"
      >
        <div className="animate-silk-marquee">
          {[0, 1].map((half) => (
            <div
              key={half}
              className="flex shrink-0 items-center gap-8 sm:gap-10 pr-8 sm:pr-10 text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-charcoal/70 whitespace-nowrap"
            >
              {[...marqueeItems, ...marqueeItems].map((word, idx) => (
                <span key={idx} className="inline-flex items-center gap-8 sm:gap-10">
                  <span
                    className={
                      /[\u0A00-\u0A7F]/.test(word)
                        ? "gurmukhi-text normal-case tracking-normal text-xs sm:text-sm text-maroon font-medium"
                        : ""
                    }
                  >
                    {word}
                  </span>
                  <span className="text-gold text-[10px]">◆</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* D. Shop by Category (Single compact 6-up row on desktop, 2x3 on mobile) + Occasion Quick Links */}
      <section data-section="Shop by Category" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-14">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-5 border-b border-charcoal/15">
          <div className="space-y-0.5">
            <p className="text-[10px] uppercase tracking-[0.24em] text-maroon font-semibold">
              {hs.categories.eyebrow}
            </p>
            <h2 className="editorial-heading text-3xl sm:text-4xl font-medium">
              {hs.categories.heading}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-charcoal/75 sm:text-right">
            {hs.categories.description}
          </p>
        </Reveal>

        <div className="pt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {categories.map((cat, idx) => (
            <Reveal key={cat.id} delay={idx * 25}>
              <Link
                href={`/collections/${cat.slug}`}
                className="group block border border-charcoal/15 bg-ivory hover:border-gold hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-cream">
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-2.5 flex items-baseline justify-between gap-1">
                  <h3 className="editorial-heading text-base sm:text-lg leading-tight text-charcoal group-hover:text-maroon truncate">
                    {cat.name}
                  </h3>
                  <span className="text-[10px] text-maroon shrink-0">→</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        {/* Redesigned Shop by Occasion Architectural Filter Bar */}
        {occasions.length > 0 && (
          <div data-section="Shop by Occasion" className="mt-7 border border-charcoal/15 bg-parchment/40">
            <div className="px-4 py-2 border-b border-charcoal/12 flex items-center justify-between bg-parchment/70">
              <span className="text-[10px] uppercase tracking-[0.24em] text-maroon font-semibold">
                {hs.occasions.eyebrow}
              </span>
              <Link
                href="/shop"
                className="text-[10px] uppercase tracking-[0.18em] text-charcoal/65 hover:text-maroon"
              >
                All Edits →
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-charcoal/12">
              {occasions.map((occ) => (
                <Link
                  key={occ.id}
                  href={`/collections/${occ.slug}`}
                  className="group px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 hover:bg-ivory transition-colors"
                >
                  <div className="min-w-0">
                    <p className="editorial-heading text-base sm:text-lg font-medium text-charcoal group-hover:text-maroon transition-colors truncate">
                      {occ.name}
                    </p>
                    <p className="hidden sm:block text-[11px] text-charcoal/60 truncate">
                      {occ.subtitle || occ.description}
                    </p>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-charcoal/40 group-hover:text-maroon group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* E. Featured Collection (4 Signature Juttis — Zero duplicate product rows) */}
      <section data-section="Featured Juttis" className="bg-parchment border-y border-charcoal/15 py-9 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-charcoal/15">
            <div className="space-y-0.5">
              <p className="text-[10px] uppercase tracking-[0.24em] text-maroon font-semibold">
                {hs.bestsellers.eyebrow}
              </p>
              <h2 className="editorial-heading text-3xl sm:text-4xl font-medium">
                {hs.bestsellers.heading}
              </h2>
              <p className="text-xs sm:text-sm text-charcoal/75">
                {hs.bestsellers.subtitle}
              </p>
            </div>
            <div className="flex items-center gap-5">
              <Link
                href="/new-arrivals"
                className="text-xs uppercase tracking-[0.18em] text-charcoal hover:text-maroon underline underline-offset-8 decoration-gold/70 font-medium"
              >
                New Arrivals →
              </Link>
              <Link
                href="/shop"
                className="text-xs uppercase tracking-[0.18em] text-maroon hover:text-maroon-dark underline underline-offset-8 font-medium"
              >
                Shop All Pairs →
              </Link>
            </div>
          </Reveal>

          {bestsellers.length === 0 ? (
            <div className="mt-6 bg-ivory border border-charcoal/15 p-8 sm:p-12 text-center space-y-4">
              <p className="text-[11px] uppercase tracking-[0.24em] text-gold-dark font-semibold">
                Inaugural Drop
              </p>
              <h3 className="editorial-heading text-2xl sm:text-3xl font-medium text-charcoal">
                First Signature Collection Launching Soon
              </h3>
              <p className="text-xs sm:text-sm text-charcoal/75 max-w-lg mx-auto leading-relaxed">
                Our first curated Punjabi jutti edit is currently being catalogued. Join our list below or follow us on Instagram to be notified first.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <Link
                  href="/our-story"
                  className="px-6 py-2.5 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.18em]"
                >
                  Discover Our Story
                </Link>
                <Link
                  href="/contact"
                  className="px-6 py-2.5 border border-charcoal text-charcoal hover:bg-charcoal hover:text-ivory transition-colors text-xs uppercase tracking-[0.18em]"
                >
                  Early Enquiries
                </Link>
              </div>
            </div>
          ) : (
            <div className="pt-6 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
              {bestsellers.map((product, idx) => (
                <Reveal key={product.id} delay={idx * 25}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* F. Heritage & Cultural Story (Consolidated Split Section) */}
      <section data-section="Heritage Story" className="bg-ivory py-9 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-12 items-center">
            <Reveal direction="left" className="lg:col-span-5">
              <div className="relative">
                <ParallaxImage
                  src={settings.heritage.image_url}
                  alt="Traditional Punjabi jutti craft inspiration"
                  className="aspect-[16/10] sm:aspect-[4/3] bg-cream border border-charcoal/15"
                  speed={0.05}
                />
              </div>
            </Reveal>

            <Reveal direction="right" className="lg:col-span-7 space-y-3.5 sm:space-y-4">
              <p className="text-[10px] uppercase tracking-[0.24em] text-gold-dark font-semibold">
                {settings.heritage.eyebrow}
              </p>
              <h2 className="editorial-heading text-3xl sm:text-4xl font-medium leading-[1.08] text-charcoal">
                {settings.heritage.heading}
              </h2>
              <p className="editorial-heading italic text-xl sm:text-2xl text-maroon border-l-2 border-gold pl-4 py-0.5">
                {settings.heritage.lead}
              </p>

              <p className="text-xs sm:text-base text-charcoal/85 leading-relaxed">
                {settings.heritage.body_paragraphs[0]}
              </p>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
                <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-charcoal">
                  {settings.heritage.closing_line}
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href={settings.heritage.cta_href}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-charcoal text-xs uppercase tracking-[0.18em] font-medium text-charcoal hover:bg-maroon hover:text-ivory hover:border-maroon transition-colors"
                  >
                    <span>{settings.heritage.cta_label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href={settings.cultural_banner.cta_href}
                    className="inline-flex items-center px-5 py-2.5 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.18em] font-medium"
                  >
                    {settings.cultural_banner.cta_label}
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* J. Why VIRSA GHAR? (Compact 4-Column Horizontal Strip) */}
      <section data-section="Why VIRSA GHAR" className="bg-maroon-dark text-ivory py-8 sm:py-12 border-y border-gold/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-ivory/15 pb-4">
            <h2 className="editorial-heading text-2xl sm:text-3xl font-medium">
              {hs.why_virsa.heading}
            </h2>
            <p className="text-xs text-gold-light/90">
              {hs.why_virsa.punjabi_subtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {hs.why_virsa.pillars.map((item, idx) => (
              <div key={item.title || idx} className="space-y-1.5">
                <p className="gurmukhi-text text-xs text-gold-light flex items-center gap-1.5">
                  <span>◆</span>
                  <span>{item.punjabi}</span>
                </p>
                <h3 className="editorial-heading text-lg sm:text-xl font-medium text-ivory">
                  {item.title}
                </h3>
                <p className="text-[11px] sm:text-xs text-ivory/75 leading-relaxed">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* L. Customer Reviews */}
      <ReviewsSection reviews={reviews} />

      {/* M. Merged Instagram Follow + Newsletter Band (Photo Grid Removed) */}
      <NewsletterSection />
    </div>
  );
}
