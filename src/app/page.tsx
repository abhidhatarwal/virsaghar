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

export const dynamic = "force-dynamic";

const WHY_PILLARS = [
  {
    index: "01",
    punjabi: "ਪੰਜਾਬੀ ਵਿਰਸਾ",
    title: "Inspired by Punjabi Heritage",
    text: "Rooted in the rich cultural traditions of Punjab, honouring motifs and silhouettes remembered across generations.",
  },
  {
    index: "02",
    punjabi: "ਬਾਰੀਕ ਹੁਨਰ",
    title: "Beautiful Craftsmanship",
    text: "Celebrating the intricate needlework, threadwork, and quiet architectural balance of classic Punjabi juttis.",
  },
  {
    index: "03",
    punjabi: "ਹਰ ਜਸ਼ਨ ਲਈ",
    title: "Made for Every Occasion",
    text: "Curated thoughtfully for bridal pheras, festive gatherings, and understated everyday wear.",
  },
  {
    index: "04",
    punjabi: "ਸਦਾਬਹਾਰ ਅੰਦਾਜ਼",
    title: "A Touch of Tradition",
    text: "Bringing timeless Punjabi aesthetics effortlessly into contemporary Indian wardrobes.",
  },
];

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

  return (
    <div className="animate-fade-in">
      {/* C. Hero Section — Split Editorial Atelier */}
      <section className="bg-ivory border-b border-charcoal/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Editorial Copy Canvas */}
            <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
              <div className="flex items-center gap-3 text-xs tracking-[0.22em] uppercase text-maroon font-medium">
                <span className="gurmukhi-text text-sm tracking-normal font-semibold">
                  ਵਿਰਸਾ ਘਰ
                </span>
                <span className="text-charcoal/30">/</span>
                <span>Bareta · Mansa · Punjab</span>
              </div>

              <h1 className="editorial-heading text-4xl sm:text-6xl xl:text-[64px] font-medium tracking-[0.01em] text-charcoal leading-[1.03]">
                {settings.hero.heading}
              </h1>

              <p className="editorial-heading italic text-2xl sm:text-3xl text-maroon leading-snug">
                {settings.hero.subtitle}
              </p>

              <p className="text-sm sm:text-base text-charcoal/80 max-w-lg leading-relaxed">
                {settings.hero.description}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-6">
                <Link
                  href={settings.hero.primary_cta_href}
                  className="px-8 py-4 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.22em] font-medium"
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

              <div className="pt-6 border-t border-charcoal/15 grid grid-cols-3 gap-4 text-[11px] uppercase tracking-[0.16em] text-charcoal/65">
                <div>
                  <span className="block text-charcoal font-medium">Sizes 3–10</span>
                  <span>Indian Fit</span>
                </div>
                <div>
                  <span className="block text-charcoal font-medium">Pan-India</span>
                  <span>Insured Dispatch</span>
                </div>
                <div>
                  <span className="block text-charcoal font-medium">A Legacy</span>
                  <span>In Every Step</span>
                </div>
              </div>
            </div>

            {/* Un-obscured Editorial Frame */}
            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="relative p-2 sm:p-3 border border-gold/55 bg-parchment">
                <div className="relative aspect-[4/5] sm:aspect-[5/4] lg:aspect-[10/11] overflow-hidden bg-cream">
                  <img
                    src={settings.hero.image_url}
                    alt="VIRSA GHAR traditional Punjabi juttis editorial showcase"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="pt-3 pb-1 px-1 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-charcoal/70">
                  <span>Folio 01 — The Heritage Edit</span>
                  <span className="gurmukhi-text tracking-normal text-xs text-maroon">
                    ਪੰਜਾਬੀ ਵਿਰਸਾ
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="phulkari-rule" aria-hidden="true" />

      {/* D. Shop by Category — Asymmetric Lookbook Index */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="grid lg:grid-cols-12 gap-6 items-end pb-10 border-b border-charcoal/15">
          <div className="lg:col-span-7 space-y-2">
            <p className="text-[10px] uppercase tracking-[0.26em] text-maroon font-semibold">
              01 / Curated Silhouettes
            </p>
            <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
              Find Your Perfect Pair
            </h2>
          </div>
          <p className="lg:col-span-5 text-sm text-charcoal/75 leading-relaxed lg:text-right">
            A collection for every mood, moment and celebration — from phulkari threadwork
            to serene daily staples.
          </p>
        </div>

        <div className="pt-10 grid lg:grid-cols-12 gap-6 sm:gap-8">
          {/* Featured Anchor Category */}
          {featuredCategory && (
            <Link
              href={`/collections/${featuredCategory.slug}`}
              className="lg:col-span-5 group flex flex-col justify-between bg-parchment border border-charcoal/15 hover:border-gold transition-colors p-4 sm:p-5"
            >
              <div className="relative aspect-[3/4] overflow-hidden bg-cream">
                <img
                  src={featuredCategory.image_url}
                  alt={featuredCategory.name}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>
              <div className="pt-5 space-y-2">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-gold-dark font-medium">
                  <span>Index 01</span>
                  <span>Featured Craft</span>
                </div>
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
          )}

          {/* 4-Tile Editorial Grid */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-7">
            {gridCategories.map((cat, idx) => (
              <Link
                key={cat.id}
                href={`/collections/${cat.slug}`}
                className="group flex flex-col border-b border-charcoal/15 pb-4"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-cream border border-charcoal/10 group-hover:border-gold transition-colors">
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="pt-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-gold-dark">
                      0{idx + 2}
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-maroon opacity-80 group-hover:opacity-100">
                      Shop Now →
                    </span>
                  </div>
                  <h3 className="editorial-heading text-2xl text-charcoal group-hover:text-maroon transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-charcoal/70 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {/* 6th Category Horizontal Editorial Strip */}
          {trailingCategory && (
            <Link
              href={`/collections/${trailingCategory.slug}`}
              className="lg:col-span-12 group grid md:grid-cols-12 gap-6 items-center border border-charcoal/15 hover:border-gold transition-colors bg-ivory p-4 sm:p-5"
            >
              <div className="md:col-span-5 aspect-[16/9] md:aspect-[16/8] overflow-hidden bg-cream">
                <img
                  src={trailingCategory.image_url}
                  alt={trailingCategory.name}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>
              <div className="md:col-span-7 md:px-4 space-y-2">
                <span className="text-[10px] uppercase tracking-[0.22em] text-gold-dark font-medium">
                  Index 06 · Daily Rotation
                </span>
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
          )}
        </div>
      </section>

      {/* E. Bestselling Collection */}
      <section className="bg-parchment border-y border-charcoal/15 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-charcoal/15">
            <div className="space-y-1.5">
              <p className="text-[10px] uppercase tracking-[0.26em] text-maroon font-semibold">
                02 / Signature Pairs
              </p>
              <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
                The Loved Collection
              </h2>
              <p className="text-sm text-charcoal/75">
                Our most-loved expressions of Punjabi craftsmanship.
              </p>
            </div>
            <Link
              href="/bestsellers"
              className="text-xs uppercase tracking-[0.2em] text-charcoal hover:text-maroon underline underline-offset-8 decoration-gold/70 font-medium"
            >
              View All Bestsellers →
            </Link>
          </div>

          <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-7">
            {bestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* F. Brand Heritage Storytelling — Atelier Monograph */}
      <section className="bg-ivory py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            {/* Offset Framed Photograph */}
            <div className="lg:col-span-6">
              <div className="relative">
                <div className="hidden sm:block absolute -inset-3 border border-gold/45 pointer-events-none translate-x-3 translate-y-3" />
                <div className="relative aspect-[10/11] overflow-hidden bg-cream border border-charcoal/15">
                  <img
                    src={settings.heritage.image_url}
                    alt="Traditional Punjabi jutti inspiration rooted in Bareta, Mansa"
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="pt-5 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-charcoal/65">
                <span>Bareta · Mansa District</span>
                <span className="gurmukhi-text tracking-normal text-xs text-maroon">
                  ਬਰੇਟਾ, ਪੰਜਾਬ
                </span>
              </div>
            </div>

            {/* Editorial Narrative */}
            <div className="lg:col-span-6 space-y-6">
              <p className="text-[10px] uppercase tracking-[0.26em] text-gold-dark font-semibold">
                03 / Heritage Monograph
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
                  className="inline-flex items-center gap-2 px-7 py-3.5 border border-charcoal text-xs uppercase tracking-[0.22em] font-medium text-charcoal hover:bg-maroon hover:text-ivory hover:border-maroon transition-colors"
                >
                  <span>{settings.heritage.cta_label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="phulkari-rule" aria-hidden="true" />

      {/* G. Shop by Occasion — Staggered 4-Part Lookbook */}
      <section className="bg-ivory py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-6 items-end pb-12 border-b border-charcoal/15">
            <div className="lg:col-span-7 space-y-2">
              <p className="text-[10px] uppercase tracking-[0.26em] text-maroon font-semibold">
                04 / Dressed for the Moment
              </p>
              <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
                Made for Every Celebration
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm text-charcoal/75 lg:text-right">
              Selected edits for pheras, sangeet evenings, festive warmth, and daily poise.
            </p>
          </div>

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
                <Link
                  key={occ.id}
                  href={`/collections/${occ.slug}`}
                  className={`group block ${stagger}`}
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-cream border border-charcoal/15 group-hover:border-gold transition-colors">
                    <img
                      src={occ.image_url}
                      alt={occ.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="pt-4 border-b border-charcoal/15 pb-3 space-y-1">
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-gold-dark">
                      <span>Look 0{idx + 1}</span>
                      <span className="text-maroon group-hover:underline">
                        Explore →
                      </span>
                    </div>
                    <h3 className="editorial-heading text-2xl font-medium text-charcoal group-hover:text-maroon transition-colors">
                      {occ.name}
                    </h3>
                    <p className="text-xs text-charcoal/70 line-clamp-2">
                      {occ.subtitle || occ.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* H. New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-charcoal/15">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-charcoal/15">
          <div className="space-y-1.5">
            <p className="text-[10px] uppercase tracking-[0.26em] text-gold-dark font-semibold">
              05 / Latest Releases
            </p>
            <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
              Fresh from Our Collection
            </h2>
          </div>
          <Link
            href="/new-arrivals"
            className="text-xs uppercase tracking-[0.2em] text-charcoal hover:text-maroon underline underline-offset-8 decoration-gold/70 font-medium"
          >
            View All New Arrivals →
          </Link>
        </div>

        <div className="pt-10 grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-7">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* I. Punjabi Cultural Editorial Banner — Architectural Sindoor Contrast */}
      <section className="bg-maroon-dark text-ivory border-y border-gold/40">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-14 lg:p-16 flex flex-col justify-center space-y-6">
            <p className="text-[10px] uppercase tracking-[0.28em] text-gold-light font-medium">
              ਵਿਰਸਾ · Riwayat & Rang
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
          </div>

          <div className="lg:col-span-6 relative min-h-[320px] sm:min-h-[420px] overflow-hidden border-t lg:border-t-0 lg:border-l border-gold/30">
            <img
              src={settings.cultural_banner.image_url}
              alt="Punjabi Phulkari textiles and heritage footwear"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* J. Why VIRSA GHAR? — Editorial Craft Ledger (Zero Generic Icon Circles) */}
      <section className="bg-ivory py-16 sm:py-24 border-b border-charcoal/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-28">
              <p className="text-[10px] uppercase tracking-[0.26em] text-maroon font-semibold">
                06 / The Virsa House
              </p>
              <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
                Why VIRSA GHAR?
              </h2>
              <p className="gurmukhi-text text-sm text-maroon font-medium">
                ਸਾਡੀ ਪਹਿਚਾਣ — ਰਵਾਇਤ ਅਤੇ ਸਲੀਕਾ
              </p>
              <p className="text-sm text-charcoal/75 leading-relaxed pt-1">
                Every pair is presented with cultural honesty, quiet comfort, and reverence
                for Punjabi heritage.
              </p>
            </div>

            <div className="lg:col-span-8 divide-y divide-charcoal/15 border-y border-charcoal/15">
              {WHY_PILLARS.map((item) => (
                <div
                  key={item.index}
                  className="py-7 sm:py-8 grid sm:grid-cols-12 gap-4 items-baseline"
                >
                  <div className="sm:col-span-3 flex items-baseline gap-3">
                    <span className="editorial-heading text-2xl text-gold-dark font-medium">
                      {item.index}
                    </span>
                    <span className="gurmukhi-text text-xs text-maroon/80">
                      {item.punjabi}
                    </span>
                  </div>
                  <div className="sm:col-span-9 space-y-1.5">
                    <h3 className="editorial-heading text-2xl font-medium text-charcoal">
                      {item.title}
                    </h3>
                    <p className="text-sm text-charcoal/75 leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* K. Instagram Section — Asymmetric Contact Sheet */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10 border-b border-charcoal/15">
          <div className="space-y-1.5">
            <p className="text-[10px] uppercase tracking-[0.26em] text-gold-dark font-semibold">
              07 / Visual Journal · @virsaghar
            </p>
            <h2 className="editorial-heading text-4xl sm:text-5xl font-medium">
              A LITTLE MORE VIRSA
            </h2>
            <p className="text-sm text-charcoal/75">
              Follow our journey, discover new collections and get inspired by Punjabi style.
            </p>
          </div>

          <a
            href={settings.instagram_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.2em] font-medium self-start sm:self-auto"
          >
            <Instagram className="w-4 h-4" />
            <span>Follow Us on Instagram</span>
          </a>
        </div>

        <div className="pt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 items-start">
          {settings.instagram_posts.slice(0, 6).map((post, i) => (
            <a
              key={i}
              href={post.link_url || settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className={`group relative aspect-[4/5] overflow-hidden bg-cream border border-charcoal/15 hover:border-gold transition-colors ${
                i % 2 === 1 ? "lg:mt-6" : ""
              }`}
            >
              <img
                src={post.image_url}
                alt={post.caption || "VIRSA GHAR Instagram journal"}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-charcoal/75 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between text-ivory">
                <p className="text-xs line-clamp-1 pr-2">{post.caption}</p>
                <Instagram className="w-3.5 h-3.5 shrink-0" />
              </div>
            </a>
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
