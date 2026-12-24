import Link from "next/link";
import { ArrowUpRight, Instagram } from "lucide-react";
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
  RecentlyViewedStrip,
  ReviewsSection,
} from "@/components/HomeClientSections";
import { Atelier3DFrame, ParallaxImage, Reveal, SilkRule } from "@/components/ScrollMotion";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getSiteSettings();
  const categories = await getCategories();
  const occasions = await getCollections("occasion");
  const { products: bestsellers } = await queryProducts({
    bestsellerOnly: true,
    limit: 8,
    sort: "bestselling",
  });
  const { products: newArrivals } = await queryProducts({
    limit: 4,
    sort: "newest",
  });
  const reviews = await getApprovedReviewsForHome(6);

  const featuredCategory = categories[0];
  const gridCategories = categories.slice(1, 5);
  const trailingCategory = categories[5];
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
      {/* C. Hero Section — Compact Mobile + Unobstructed Split Sanctuary */}
      <section className="bg-ivory border-b border-charcoal/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-10 lg:py-14 lg:min-h-[70vh] flex items-center">
          <div className="grid lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center w-full">
            <div className="lg:col-span-5 space-y-3 sm:space-y-5 order-2 lg:order-1">
              <h1 className="animate-hero-rise editorial-heading text-3xl sm:text-5xl xl:text-[54px] font-medium tracking-[0.015em] text-charcoal leading-[1.06]">
                {settings.hero.heading}
              </h1>

              <p className="animate-hero-rise-delay-1 editorial-heading italic text-xl sm:text-2xl lg:text-3xl text-maroon leading-snug">
                {settings.hero.subtitle}
              </p>

              <p className="animate-hero-rise-delay-2 text-xs sm:text-base text-charcoal/80 max-w-md leading-relaxed">
                {settings.hero.description}
              </p>

              <div className="animate-hero-rise-delay-3 pt-1 flex flex-wrap items-center gap-4 sm:gap-6">
                <Link
                  href={settings.hero.primary_cta_href}
                  className="px-6 py-3 sm:px-8 sm:py-4 bg-maroon text-ivory hover:bg-maroon-dark transition-all duration-300 hover:-translate-y-0.5 text-[11px] sm:text-xs uppercase tracking-[0.2em] font-medium shadow-xs"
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
              <Atelier3DFrame intensity={7}>
                <div className="p-1.5 sm:p-3 bg-parchment border border-gold/55 shadow-[0_18px_40px_-20px_rgba(38,35,31,0.24)]">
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

      {/* Continuous Non-Stop Silk Heritage Marquee */}
      <div
        className="bg-parchment border-b border-charcoal/12 overflow-hidden py-2.5 sm:py-3 select-none"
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

      {/* D. Shop by Category — Compact 2-Col Mobile / Asymmetric Desktop */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-18">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-6 sm:pb-8 border-b border-charcoal/15">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.24em] text-maroon font-semibold">
              {hs.categories.eyebrow}
            </p>
            <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
              {hs.categories.heading}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-charcoal/75 max-w-md sm:text-right">
            {hs.categories.description}
          </p>
        </Reveal>

        {/* Mobile Compact 2x3 Category Grid */}
        <div className="pt-6 grid grid-cols-2 gap-3 lg:hidden">
          {categories.map((cat, idx) => (
            <Reveal key={cat.id} delay={idx * 35}>
              <Link
                href={`/collections/${cat.slug}`}
                className="group block border border-charcoal/15 bg-ivory hover:border-gold transition-colors"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-cream">
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-2.5 flex items-baseline justify-between gap-1">
                  <h3 className="editorial-heading text-lg leading-tight text-charcoal group-hover:text-maroon truncate">
                    {cat.name}
                  </h3>
                  <span className="text-[10px] text-maroon shrink-0">→</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>

        {/* Desktop Asymmetric Lookbook Grid */}
        <div className="pt-9 hidden lg:grid lg:grid-cols-12 gap-7">
          {featuredCategory && (
            <Reveal delay={40} className="lg:col-span-5 flex">
              <Atelier3DFrame intensity={5} className="w-full flex">
                <Link
                  href={`/collections/${featuredCategory.slug}`}
                  className="w-full group flex flex-col justify-between bg-parchment border border-charcoal/15 hover:border-gold transition-all duration-300 p-5"
                >
                  <div className="relative aspect-[4/4.6] overflow-hidden bg-cream">
                    <img
                      src={featuredCategory.image_url}
                      alt={featuredCategory.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="pt-5 space-y-1.5">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-gold-dark font-medium">
                      {hs.categories.featured_badge}
                    </p>
                    <h3 className="editorial-heading text-3xl text-charcoal group-hover:text-maroon transition-colors">
                      {featuredCategory.name}
                    </h3>
                    <p className="text-sm text-charcoal/75 line-clamp-2 leading-relaxed">
                      {featuredCategory.description}
                    </p>
                    <span className="inline-flex items-center gap-1 pt-1 text-[11px] uppercase tracking-[0.2em] font-medium text-maroon group-hover:underline underline-offset-4">
                      Shop {featuredCategory.name} →
                    </span>
                  </div>
                </Link>
              </Atelier3DFrame>
            </Reveal>
          )}

          <div className="lg:col-span-7 grid grid-cols-2 gap-6">
            {gridCategories.map((cat, idx) => (
              <Reveal key={cat.id} delay={idx * 45}>
                <Link
                  href={`/collections/${cat.slug}`}
                  className="group flex flex-col border-b border-charcoal/15 pb-3.5 transition-transform duration-300 hover:-translate-y-1"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-cream border border-charcoal/10 group-hover:border-gold group-hover:shadow-md transition-all duration-300">
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="pt-3 space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="editorial-heading text-2xl text-charcoal group-hover:text-maroon transition-colors">
                        {cat.name}
                      </h3>
                      <span className="text-[10px] uppercase tracking-[0.18em] text-maroon opacity-80 group-hover:opacity-100 shrink-0">
                        {hs.categories.cta_label}
                      </span>
                    </div>
                    <p className="text-xs text-charcoal/70 line-clamp-1 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>

          {trailingCategory && (
            <Reveal delay={140} className="lg:col-span-12">
              <Link
                href={`/collections/${trailingCategory.slug}`}
                className="group grid md:grid-cols-12 gap-6 items-center border border-charcoal/15 hover:border-gold transition-colors bg-ivory p-4"
              >
                <div className="md:col-span-4 aspect-[16/9] overflow-hidden bg-cream">
                  <img
                    src={trailingCategory.image_url}
                    alt={trailingCategory.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="md:col-span-8 md:px-3 space-y-1.5">
                  <h3 className="editorial-heading text-3xl text-charcoal group-hover:text-maroon transition-colors">
                    {trailingCategory.name}
                  </h3>
                  <p className="text-sm text-charcoal/75 max-w-xl leading-relaxed">
                    {trailingCategory.description}
                  </p>
                  <span className="inline-block pt-1 text-[11px] uppercase tracking-[0.2em] font-medium text-maroon group-hover:underline underline-offset-4">
                    Explore {trailingCategory.name} →
                  </span>
                </div>
              </Link>
            </Reveal>
          )}
        </div>
      </section>

      {/* E. Bestselling Collection (4 compact cards on mobile, up to 8 on md+) */}
      <section className="bg-parchment border-y border-charcoal/15 py-10 sm:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 sm:pb-8 border-b border-charcoal/15">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-[0.24em] text-maroon font-semibold">
                {hs.bestsellers.eyebrow}
              </p>
              <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
                {hs.bestsellers.heading}
              </h2>
              <p className="text-xs sm:text-sm text-charcoal/75">
                {hs.bestsellers.subtitle}
              </p>
            </div>
            <Link
              href="/bestsellers"
              className="text-xs uppercase tracking-[0.18em] text-charcoal hover:text-maroon underline underline-offset-8 decoration-gold/70 font-medium"
            >
              {hs.bestsellers.cta_label}
            </Link>
          </Reveal>

          <div className="pt-6 sm:pt-8 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
            {bestsellers.map((product, idx) => (
              <Reveal
                key={product.id}
                delay={(idx % 4) * 45}
                className={idx >= 4 ? "hidden md:block" : ""}
              >
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* F. Brand Heritage Storytelling — Compact Mobile / Parallax Desktop */}
      <section className="bg-ivory py-10 sm:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-7 lg:gap-14 items-center">
            <Reveal direction="left" className="lg:col-span-5">
              <Atelier3DFrame intensity={5}>
                <div className="relative">
                  <div className="hidden sm:block absolute -inset-3 border border-gold/45 pointer-events-none translate-x-3 translate-y-3" />
                  <ParallaxImage
                    src={settings.heritage.image_url}
                    alt="Traditional Punjabi jutti craft inspiration"
                    className="aspect-[4/3] sm:aspect-[10/11] bg-cream border border-charcoal/15 shadow-sm"
                    speed={0.1}
                  />
                </div>
              </Atelier3DFrame>
            </Reveal>

            <Reveal direction="right" delay={80} className="lg:col-span-7 space-y-4 sm:space-y-5">
              <p className="text-[10px] uppercase tracking-[0.24em] text-gold-dark font-semibold">
                {settings.heritage.eyebrow}
              </p>
              <h2 className="editorial-heading text-3xl sm:text-5xl font-medium leading-[1.08] text-charcoal">
                {settings.heritage.heading}
              </h2>
              <p className="editorial-heading italic text-xl sm:text-3xl text-maroon border-l-2 border-gold pl-4 py-0.5">
                {settings.heritage.lead}
              </p>

              <div className="space-y-3 text-xs sm:text-base text-charcoal/85 leading-relaxed">
                {settings.heritage.body_paragraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
                <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-charcoal">
                  {settings.heritage.closing_line}
                </p>
                <Link
                  href={settings.heritage.cta_href}
                  className="inline-flex items-center gap-2 px-6 py-3 border border-charcoal text-xs uppercase tracking-[0.2em] font-medium text-charcoal hover:bg-maroon hover:text-ivory hover:border-maroon transition-all duration-300"
                >
                  <span>{settings.heritage.cta_label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SilkRule />
      </div>

      {/* G. Shop by Occasion — 2x2 Compact Mobile / Staggered Lookbook Desktop */}
      <section className="bg-ivory py-10 sm:py-18">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-6 sm:pb-10 border-b border-charcoal/15">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-[0.24em] text-maroon font-semibold">
                {hs.occasions.eyebrow}
              </p>
              <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
                {hs.occasions.heading}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-charcoal/75 sm:text-right">
              {hs.occasions.description}
            </p>
          </Reveal>

          <div className="pt-6 sm:pt-9 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 items-start">
            {occasions.map((occ, idx) => {
              const stagger =
                idx === 1
                  ? "lg:pt-8"
                  : idx === 2
                  ? "lg:pt-3"
                  : idx === 3
                  ? "lg:pt-10"
                  : "";
              return (
                <Reveal key={occ.id} delay={idx * 45} className={stagger}>
                  <Atelier3DFrame intensity={5}>
                    <Link href={`/collections/${occ.slug}`} className="group block">
                      <div className="relative aspect-[4/5] sm:aspect-[3/4] overflow-hidden bg-cream border border-charcoal/15 group-hover:border-gold group-hover:shadow-md transition-all duration-300">
                        <img
                          src={occ.image_url}
                          alt={occ.name}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                        />
                      </div>
                      <div className="pt-2.5 sm:pt-3.5 border-b border-charcoal/15 pb-2 sm:pb-3 space-y-0.5">
                        <div className="flex items-baseline justify-between gap-1">
                          <h3 className="editorial-heading text-lg sm:text-2xl font-medium text-charcoal group-hover:text-maroon transition-colors leading-tight">
                            {occ.name}
                          </h3>
                          <span className="hidden sm:inline text-[10px] uppercase tracking-[0.18em] text-maroon group-hover:underline shrink-0">
                            {hs.occasions.cta_label}
                          </span>
                        </div>
                        <p className="hidden sm:block text-xs text-charcoal/70 line-clamp-2">
                          {occ.subtitle || occ.description}
                        </p>
                      </div>
                    </Link>
                  </Atelier3DFrame>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* H. New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-18 border-t border-charcoal/15">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-6 sm:pb-8 border-b border-charcoal/15">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.24em] text-gold-dark font-semibold">
              {hs.new_arrivals.eyebrow}
            </p>
            <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
              {hs.new_arrivals.heading}
            </h2>
          </div>
          <Link
            href="/new-arrivals"
            className="text-xs uppercase tracking-[0.18em] text-charcoal hover:text-maroon underline underline-offset-8 decoration-gold/70 font-medium"
          >
            {hs.new_arrivals.cta_label}
          </Link>
        </Reveal>

        <div className="pt-6 sm:pt-8 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
          {newArrivals.map((product, idx) => (
            <Reveal key={product.id} delay={idx * 45}>
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* I. Punjabi Cultural Editorial Banner */}
      <section className="bg-maroon-dark text-ivory border-y border-gold/40">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 items-stretch">
          <Reveal
            direction="left"
            className="lg:col-span-6 p-6 sm:p-12 lg:p-14 flex flex-col justify-center space-y-4 sm:space-y-5"
          >
            <p className="text-[10px] uppercase tracking-[0.26em] text-gold-light font-medium">
              {settings.cultural_banner.eyebrow}
            </p>
            <h2 className="editorial-heading text-2xl sm:text-4xl lg:text-5xl font-medium leading-[1.08] tracking-wide">
              {settings.cultural_banner.heading}
            </h2>
            <p className="editorial-heading italic text-lg sm:text-2xl text-gold-light/95">
              {settings.cultural_banner.subtitle}
            </p>
            <div className="pt-1">
              <Link
                href={settings.cultural_banner.cta_href}
                className="inline-block px-6 py-3 sm:px-8 sm:py-3.5 bg-gold-light text-charcoal hover:bg-champagne transition-colors text-[11px] sm:text-xs uppercase tracking-[0.2em] font-semibold"
              >
                {settings.cultural_banner.cta_label}
              </Link>
            </div>
          </Reveal>

          <div className="lg:col-span-6 relative h-52 sm:h-auto sm:min-h-[360px] overflow-hidden border-t lg:border-t-0 lg:border-l border-gold/30">
            <ParallaxImage
              src={settings.cultural_banner.image_url}
              alt="Punjabi Phulkari textiles and heritage footwear"
              className="w-full h-full"
              speed={0.09}
            />
          </div>
        </div>
      </section>

      {/* J. Why VIRSA GHAR? — 2x2 Compact Mobile Grid / Sculpted Ledger Desktop */}
      <section className="bg-ivory py-10 sm:py-18 border-b border-charcoal/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-14 items-start">
            <Reveal className="lg:col-span-4 space-y-2.5 lg:sticky lg:top-28">
              <p className="text-[10px] uppercase tracking-[0.24em] text-maroon font-semibold">
                {hs.why_virsa.eyebrow}
              </p>
              <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
                {hs.why_virsa.heading}
              </h2>
              <p className="gurmukhi-text text-sm text-maroon font-medium">
                {hs.why_virsa.punjabi_subtitle}
              </p>
              <p className="text-xs sm:text-sm text-charcoal/75 leading-relaxed">
                {hs.why_virsa.description}
              </p>
            </Reveal>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 lg:divide-y divide-charcoal/15 lg:border-y border-charcoal/15 gap-4 lg:gap-0">
              {hs.why_virsa.pillars.map((item, idx) => (
                <Reveal
                  key={item.title || idx}
                  delay={idx * 45}
                  className="p-4 sm:p-0 sm:py-5 lg:py-6 border lg:border-0 border-charcoal/12 bg-parchment/45 lg:bg-transparent grid lg:grid-cols-12 gap-2 sm:gap-4 items-baseline"
                >
                  <div className="lg:col-span-4 flex items-baseline gap-2">
                    <span className="text-gold text-xs" aria-hidden="true">
                      ◆
                    </span>
                    <span className="gurmukhi-text text-xs sm:text-sm text-maroon font-medium">
                      {item.punjabi}
                    </span>
                  </div>
                  <div className="lg:col-span-8 space-y-1">
                    <h3 className="editorial-heading text-xl sm:text-2xl font-medium text-charcoal">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-charcoal/75 leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* K. Instagram Section — 3x2 Compact Mobile / 6-Across Desktop */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-18">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 sm:pb-8 border-b border-charcoal/15">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.24em] text-gold-dark font-semibold">
              {hs.instagram.eyebrow}
            </p>
            <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
              {hs.instagram.heading}
            </h2>
            <p className="text-xs sm:text-sm text-charcoal/75">
              {hs.instagram.subtitle}
            </p>
          </div>

          <a
            href={settings.instagram_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-6 sm:py-3 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-[11px] sm:text-xs uppercase tracking-[0.18em] font-medium self-start sm:self-auto"
          >
            <Instagram className="w-3.5 h-3.5" />
            <span>{hs.instagram.cta_label}</span>
          </a>
        </Reveal>

        <div className="pt-6 sm:pt-8 grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-4 items-start">
          {settings.instagram_posts.slice(0, 6).map((post, i) => (
            <Reveal
              key={post.id || i}
              delay={i * 35}
              className={i % 2 === 1 ? "lg:mt-5" : ""}
            >
              <a
                href={post.link_url || settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block aspect-square sm:aspect-[4/5] overflow-hidden bg-cream border border-charcoal/15 hover:border-gold hover:shadow-md transition-all duration-300 hover:-translate-y-1"
              >
                <img
                  src={post.image_url}
                  alt={post.caption || "VIRSA GHAR Instagram journal"}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                />
                <div className="hidden sm:flex absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-charcoal/75 to-transparent opacity-0 group-hover:opacity-100 transition-opacity items-end justify-between text-ivory">
                  <p className="text-xs line-clamp-1 pr-2">{post.caption}</p>
                  <Instagram className="w-3.5 h-3.5 shrink-0" />
                </div>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      {/* L. Customer Reviews */}
      <ReviewsSection reviews={reviews} />

      {/* Recently Viewed (if any) */}
      <RecentlyViewedStrip />

      {/* M. Newsletter */}
      <NewsletterSection />
    </div>
  );
}
