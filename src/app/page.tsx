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
import { Atelier3DFrame, ParallaxImage, Reveal } from "@/components/ScrollMotion";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getSiteSettings();
  const categories = await getCategories();
  const occasions = await getCollections("occasion");
  const { products: bestsellers } = await queryProducts({
    bestsellerOnly: true,
    limit: 4,
    sort: "bestselling",
  });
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
      {/* C. Hero Section — Uncovered Landscape Showcase + Concise Editorial Intro */}
      <section className="bg-ivory border-b border-charcoal/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-10 lg:py-12">
          <div className="grid lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-5 space-y-3 sm:space-y-4 order-2 lg:order-1">
              <h1 className="animate-hero-rise editorial-heading text-3xl sm:text-5xl xl:text-[52px] font-medium tracking-[0.015em] text-charcoal leading-[1.06]">
                {settings.hero.heading}
              </h1>

              <p className="animate-hero-rise-delay-1 editorial-heading italic text-xl sm:text-2xl lg:text-[26px] text-maroon leading-snug">
                {settings.hero.subtitle}
              </p>

              <p className="animate-hero-rise-delay-2 text-xs sm:text-base text-charcoal/80 max-w-md leading-relaxed">
                {settings.hero.description}
              </p>

              <div className="animate-hero-rise-delay-3 pt-1 flex flex-wrap items-center gap-4 sm:gap-6">
                <Link
                  href={settings.hero.primary_cta_href}
                  className="px-6 py-3 sm:px-7 sm:py-3.5 bg-maroon text-ivory hover:bg-maroon-dark transition-all duration-200 hover:-translate-y-0.5 text-[11px] sm:text-xs uppercase tracking-[0.2em] font-medium"
                >
                  {settings.hero.primary_cta_label}
                </Link>
                <Link
                  href={settings.hero.secondary_cta_href}
                  className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs uppercase tracking-[0.18em] font-medium text-charcoal hover:text-maroon underline underline-offset-8 decoration-gold/70 transition-colors"
                >
                  <span>{settings.hero.secondary_cta_label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 order-1 lg:order-2">
              <Atelier3DFrame>
                <div className="p-1.5 sm:p-2.5 bg-parchment border border-gold/55 shadow-sm">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-cream">
                    <img
                      src={settings.hero.image_url}
                      alt="VIRSA GHAR traditional Punjabi juttis editorial showcase"
                      className="animate-hero-image w-full h-full object-cover object-center"
                    />
                  </div>
                </div>
              </Atelier3DFrame>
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-14">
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

        {/* Occasion Quick Edits (Zero duplicate product photo cards) */}
        {occasions.length > 0 && (
          <div className="pt-5 mt-5 border-t border-charcoal/10 flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="text-[10px] uppercase tracking-[0.22em] text-gold-dark font-semibold mr-1">
              {hs.occasions.eyebrow}:
            </span>
            {occasions.map((occ) => (
              <Link
                key={occ.id}
                href={`/collections/${occ.slug}`}
                className="px-3.5 py-1.5 bg-parchment/80 border border-charcoal/15 hover:border-maroon hover:text-maroon transition-colors text-xs"
              >
                {occ.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* E. Featured Collection (4 Signature Juttis — Zero duplicate product rows) */}
      <section className="bg-parchment border-y border-charcoal/15 py-9 sm:py-14">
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

          <div className="pt-6 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
            {bestsellers.map((product, idx) => (
              <Reveal key={product.id} delay={idx * 25}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* F. Heritage & Cultural Story (Consolidated Split Section) */}
      <section className="bg-ivory py-9 sm:py-14">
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
      <section className="bg-maroon-dark text-ivory py-8 sm:py-12 border-y border-gold/30">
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
