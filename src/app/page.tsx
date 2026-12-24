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
      {/* C. Hero Section — Unobstructed Editorial Split Sanctuary */}
      <section className="bg-ivory border-b border-charcoal/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16 min-h-[72vh] flex items-center">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center w-full">
            {/* Editorial Copy Canvas (Zero overlap over photo) */}
            <div className="lg:col-span-5 space-y-5 sm:space-y-6 order-2 lg:order-1">
              <h1 className="animate-hero-rise editorial-heading text-4xl sm:text-5xl xl:text-[56px] font-medium tracking-[0.015em] text-charcoal leading-[1.04]">
                {settings.hero.heading}
              </h1>

              <p className="animate-hero-rise-delay-1 editorial-heading italic text-2xl sm:text-3xl text-maroon leading-snug">
                {settings.hero.subtitle}
              </p>

              <p className="animate-hero-rise-delay-2 text-sm sm:text-base text-charcoal/80 max-w-md leading-relaxed">
                {settings.hero.description}
              </p>

              <div className="animate-hero-rise-delay-3 pt-2 flex flex-wrap items-center gap-6">
                <Link
                  href={settings.hero.primary_cta_href}
                  className="px-8 py-4 bg-maroon text-ivory hover:bg-maroon-dark transition-all duration-300 hover:-translate-y-0.5 text-xs uppercase tracking-[0.22em] font-medium shadow-xs"
                >
                  {settings.hero.primary_cta_label}
                </Link>
                <Link
                  href={settings.hero.secondary_cta_href}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] font-medium text-charcoal hover:text-maroon underline underline-offset-8 decoration-gold/70 transition-colors"
                >
                  <span>{settings.hero.secondary_cta_label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* 100% Uncovered 3D Interactive Landscape Frame */}
            <div className="lg:col-span-7 order-1 lg:order-2">
              <Atelier3DFrame intensity={7}>
                <div className="p-2 sm:p-3 bg-parchment border border-gold/55 shadow-[0_20px_45px_-22px_rgba(38,35,31,0.28)]">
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

      {/* Continuous Non-Stop Silk Heritage Marquee (Exact 2 halves for zero seam jump) */}
      <div
        className="bg-parchment border-b border-charcoal/12 overflow-hidden py-3 select-none"
        aria-hidden="true"
      >
        <div className="animate-silk-marquee">
          {[0, 1].map((half) => (
            <div
              key={half}
              className="flex shrink-0 items-center gap-10 pr-10 text-[11px] uppercase tracking-[0.28em] text-charcoal/70 whitespace-nowrap"
            >
              {[...marqueeItems, ...marqueeItems].map((word, idx) => (
                <span key={idx} className="inline-flex items-center gap-10">
                  <span
                    className={
                      /[\u0A00-\u0A7F]/.test(word)
                        ? "gurmukhi-text normal-case tracking-normal text-sm text-maroon font-medium"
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

      {/* D. Shop by Category — Asymmetric Lookbook */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <Reveal className="grid lg:grid-cols-12 gap-6 items-end pb-10 border-b border-charcoal/15">
          <div className="lg:col-span-7 space-y-2">
            <p className="text-[10px] uppercase tracking-[0.26em] text-maroon font-semibold">
              {hs.categories.eyebrow}
            </p>
            <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
              {hs.categories.heading}
            </h2>
          </div>
          <p className="lg:col-span-5 text-sm text-charcoal/75 leading-relaxed lg:text-right">
            {hs.categories.description}
          </p>
        </Reveal>

        <div className="pt-10 grid lg:grid-cols-12 gap-6 sm:gap-8">
          {featuredCategory && (
            <Reveal delay={40} className="lg:col-span-5 flex">
              <Atelier3DFrame intensity={5} className="w-full flex">
                <Link
                  href={`/collections/${featuredCategory.slug}`}
                  className="w-full group flex flex-col justify-between bg-parchment border border-charcoal/15 hover:border-gold transition-all duration-300 p-4 sm:p-5"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-cream">
                    <img
                      src={featuredCategory.image_url}
                      alt={featuredCategory.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="pt-5 space-y-2">
                    <p className="text-[10px] uppercase tracking-[0.22em] text-gold-dark font-medium">
                      {hs.categories.featured_badge}
                    </p>
                    <h3 className="editorial-heading text-3xl text-charcoal group-hover:text-maroon transition-colors">
                      {featuredCategory.name}
                    </h3>
                    <p className="text-sm text-charcoal/75 leading-relaxed">
                      {featuredCategory.description}
                    </p>
                    <span className="inline-flex items-center gap-1 pt-2 text-[11px] uppercase tracking-[0.2em] font-medium text-maroon group-hover:underline underline-offset-4">
                      Shop {featuredCategory.name} →
                    </span>
                  </div>
                </Link>
              </Atelier3DFrame>
            </Reveal>
          )}

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-7">
            {gridCategories.map((cat, idx) => (
              <Reveal key={cat.id} delay={idx * 45}>
                <Link
                  href={`/collections/${cat.slug}`}
                  className="group flex flex-col border-b border-charcoal/15 pb-4 transition-transform duration-300 hover:-translate-y-1"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-cream border border-charcoal/10 group-hover:border-gold group-hover:shadow-md transition-all duration-300">
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="pt-3.5 space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="editorial-heading text-2xl text-charcoal group-hover:text-maroon transition-colors">
                        {cat.name}
                      </h3>
                      <span className="text-[10px] uppercase tracking-[0.18em] text-maroon opacity-80 group-hover:opacity-100 shrink-0">
                        {hs.categories.cta_label}
                      </span>
                    </div>
                    <p className="text-xs text-charcoal/70 line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>

          {trailingCategory && (
            <Reveal delay={180} className="lg:col-span-12">
              <Link
                href={`/collections/${trailingCategory.slug}`}
                className="group grid md:grid-cols-12 gap-6 items-center border border-charcoal/15 hover:border-gold transition-colors bg-ivory p-4 sm:p-5"
              >
                <div className="md:col-span-5 aspect-[16/9] md:aspect-[16/8] overflow-hidden bg-cream">
                  <img
                    src={trailingCategory.image_url}
                    alt={trailingCategory.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="md:col-span-7 md:px-4 space-y-2">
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

      {/* E. Bestselling Collection */}
      <section className="bg-parchment border-y border-charcoal/15 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-charcoal/15">
            <div className="space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.26em] text-maroon font-semibold">
                {hs.bestsellers.eyebrow}
              </p>
              <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
                {hs.bestsellers.heading}
              </h2>
              <p className="text-sm text-charcoal/75">
                {hs.bestsellers.subtitle}
              </p>
            </div>
            <Link
              href="/bestsellers"
              className="text-xs uppercase tracking-[0.2em] text-charcoal hover:text-maroon underline underline-offset-8 decoration-gold/70 font-medium"
            >
              {hs.bestsellers.cta_label}
            </Link>
          </Reveal>

          <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-7">
            {bestsellers.map((product, idx) => (
              <Reveal key={product.id} delay={(idx % 4) * 45}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* F. Brand Heritage Storytelling — Parallax Atelier Story */}
      <section className="bg-ivory py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <Reveal direction="left" className="lg:col-span-6">
              <Atelier3DFrame intensity={5}>
                <div className="relative">
                  <div className="hidden sm:block absolute -inset-3 border border-gold/45 pointer-events-none translate-x-3 translate-y-3" />
                  <ParallaxImage
                    src={settings.heritage.image_url}
                    alt="Traditional Punjabi jutti craft inspiration"
                    className="aspect-[10/11] bg-cream border border-charcoal/15 shadow-sm"
                    speed={0.11}
                  />
                </div>
              </Atelier3DFrame>
            </Reveal>

            <Reveal direction="right" delay={120} className="lg:col-span-6 space-y-6">
              <p className="text-[10px] uppercase tracking-[0.26em] text-gold-dark font-semibold">
                {settings.heritage.eyebrow}
              </p>
              <h2 className="editorial-heading text-4xl sm:text-5xl font-medium leading-[1.08] text-charcoal">
                {settings.heritage.heading}
              </h2>
              <p className="editorial-heading italic text-2xl sm:text-3xl text-maroon border-l-2 border-gold pl-5 py-1">
                {settings.heritage.lead}
              </p>

              <div className="space-y-4 text-sm sm:text-base text-charcoal/85 leading-relaxed">
                {settings.heritage.body_paragraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <p className="text-xs uppercase tracking-[0.18em] font-semibold text-charcoal pt-2">
                {settings.heritage.closing_line}
              </p>

              <div className="pt-2">
                <Link
                  href={settings.heritage.cta_href}
                  className="inline-flex items-center gap-2 px-7 py-3.5 border border-charcoal text-xs uppercase tracking-[0.22em] font-medium text-charcoal hover:bg-maroon hover:text-ivory hover:border-maroon transition-all duration-300"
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

      {/* G. Shop by Occasion — Staggered 4-Part Lookbook */}
      <section className="bg-ivory py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="grid lg:grid-cols-12 gap-6 items-end pb-12 border-b border-charcoal/15">
            <div className="lg:col-span-7 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.26em] text-maroon font-semibold">
                {hs.occasions.eyebrow}
              </p>
              <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
                {hs.occasions.heading}
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm text-charcoal/75 lg:text-right">
              {hs.occasions.description}
            </p>
          </Reveal>

          <div className="pt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 items-start">
            {occasions.map((occ, idx) => {
              const stagger =
                idx === 1
                  ? "lg:pt-10"
                  : idx === 2
                  ? "lg:pt-4"
                  : idx === 3
                  ? "lg:pt-14"
                  : "";
              return (
                <Reveal key={occ.id} delay={idx * 45} className={stagger}>
                  <Atelier3DFrame intensity={5}>
                    <Link href={`/collections/${occ.slug}`} className="group block">
                      <div className="relative aspect-[3/4] overflow-hidden bg-cream border border-charcoal/15 group-hover:border-gold group-hover:shadow-md transition-all duration-300">
                        <img
                          src={occ.image_url}
                          alt={occ.name}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                        />
                      </div>
                      <div className="pt-4 border-b border-charcoal/15 pb-3 space-y-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="editorial-heading text-2xl font-medium text-charcoal group-hover:text-maroon transition-colors">
                            {occ.name}
                          </h3>
                          <span className="text-[10px] uppercase tracking-[0.18em] text-maroon group-hover:underline shrink-0">
                            {hs.occasions.cta_label}
                          </span>
                        </div>
                        <p className="text-xs text-charcoal/70 line-clamp-2">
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-charcoal/15">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-charcoal/15">
          <div className="space-y-1.5">
            <p className="text-[10px] uppercase tracking-[0.26em] text-gold-dark font-semibold">
              {hs.new_arrivals.eyebrow}
            </p>
            <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
              {hs.new_arrivals.heading}
            </h2>
          </div>
          <Link
            href="/new-arrivals"
            className="text-xs uppercase tracking-[0.2em] text-charcoal hover:text-maroon underline underline-offset-8 decoration-gold/70 font-medium"
          >
            {hs.new_arrivals.cta_label}
          </Link>
        </Reveal>

        <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-7">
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
            className="lg:col-span-6 p-8 sm:p-14 lg:p-16 flex flex-col justify-center space-y-6"
          >
            <p className="text-[10px] uppercase tracking-[0.28em] text-gold-light font-medium">
              {settings.cultural_banner.eyebrow}
            </p>
            <h2 className="editorial-heading text-3xl sm:text-5xl font-medium leading-[1.08] tracking-wide">
              {settings.cultural_banner.heading}
            </h2>
            <p className="editorial-heading italic text-xl sm:text-2xl text-gold-light/95">
              {settings.cultural_banner.subtitle}
            </p>
            <div className="pt-2">
              <Link
                href={settings.cultural_banner.cta_href}
                className="inline-block px-8 py-4 bg-gold-light text-charcoal hover:bg-champagne transition-colors text-xs uppercase tracking-[0.22em] font-semibold"
              >
                {settings.cultural_banner.cta_label}
              </Link>
            </div>
          </Reveal>

          <div className="lg:col-span-6 relative min-h-[320px] sm:min-h-[420px] overflow-hidden border-t lg:border-t-0 lg:border-l border-gold/30">
            <ParallaxImage
              src={settings.cultural_banner.image_url}
              alt="Punjabi Phulkari textiles and heritage footwear"
              className="w-full h-full min-h-[320px] sm:min-h-[420px]"
              speed={0.07}
            />
          </div>
        </div>
      </section>

      {/* J. Why VIRSA GHAR? — Sculpted Craft Values */}
      <section className="bg-ivory py-16 sm:py-24 border-b border-charcoal/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <Reveal className="lg:col-span-4 space-y-4 lg:sticky lg:top-28">
              <p className="text-[10px] uppercase tracking-[0.26em] text-maroon font-semibold">
                {hs.why_virsa.eyebrow}
              </p>
              <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
                {hs.why_virsa.heading}
              </h2>
              <p className="gurmukhi-text text-sm text-maroon font-medium">
                {hs.why_virsa.punjabi_subtitle}
              </p>
              <p className="text-sm text-charcoal/75 leading-relaxed pt-1">
                {hs.why_virsa.description}
              </p>
            </Reveal>

            <div className="lg:col-span-8 divide-y divide-charcoal/15 border-y border-charcoal/15">
              {hs.why_virsa.pillars.map((item, idx) => (
                <Reveal
                  key={item.title || idx}
                  delay={idx * 45}
                  className="py-7 sm:py-8 grid sm:grid-cols-12 gap-4 items-baseline"
                >
                  <div className="sm:col-span-4 flex items-baseline gap-2.5">
                    <span className="text-gold text-xs" aria-hidden="true">
                      ◆
                    </span>
                    <span className="gurmukhi-text text-sm text-maroon font-medium">
                      {item.punjabi}
                    </span>
                  </div>
                  <div className="sm:col-span-8 space-y-1.5">
                    <h3 className="editorial-heading text-2xl font-medium text-charcoal">
                      {item.title}
                    </h3>
                    <p className="text-sm text-charcoal/75 leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* K. Instagram Section — Staggered Visual Journal */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-charcoal/15">
          <div className="space-y-1.5">
            <p className="text-[10px] uppercase tracking-[0.26em] text-gold-dark font-semibold">
              {hs.instagram.eyebrow}
            </p>
            <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
              {hs.instagram.heading}
            </h2>
            <p className="text-sm text-charcoal/75">
              {hs.instagram.subtitle}
            </p>
          </div>

          <a
            href={settings.instagram_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.2em] font-medium self-start sm:self-auto"
          >
            <Instagram className="w-4 h-4" />
            <span>{hs.instagram.cta_label}</span>
          </a>
        </Reveal>

        <div className="pt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 items-start">
          {settings.instagram_posts.slice(0, 6).map((post, i) => (
            <Reveal
              key={post.id || i}
              delay={i * 35}
              className={i % 2 === 1 ? "lg:mt-6" : ""}
            >
              <a
                href={post.link_url || settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block aspect-[4/5] overflow-hidden bg-cream border border-charcoal/15 hover:border-gold hover:shadow-md transition-all duration-300 hover:-translate-y-1"
              >
                <img
                  src={post.image_url}
                  alt={post.caption || "VIRSA GHAR Instagram journal"}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-charcoal/75 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between text-ivory">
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
