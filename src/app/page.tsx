import Link from "next/link";
import { Award, CalendarHeart, Compass, Sparkles, Instagram } from "lucide-react";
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

  const whyItems = [
    {
      icon: Compass,
      title: "Inspired by Punjabi Heritage",
      desc: "Rooted in the rich cultural traditions of Punjab.",
    },
    {
      icon: Sparkles,
      title: "Beautiful Craftsmanship",
      desc: "Celebrating the intricate details of Punjabi juttis.",
    },
    {
      icon: CalendarHeart,
      title: "Made for Every Occasion",
      desc: "From everyday styling to weddings and celebrations.",
    },
    {
      icon: Award,
      title: "A Touch of Tradition",
      desc: "Bringing timeless Punjabi aesthetics into modern wardrobes.",
    },
  ];

  return (
    <div className="bg-ivory">
      {/* C. Hero Section */}
      <section className="relative min-h-[78vh] sm:min-h-[85vh] flex items-end sm:items-center overflow-hidden border-b-2 border-gold/50">
        <img
          src={settings.hero.image_url}
          alt="VIRSA GHAR traditional Punjabi juttis editorial showcase"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-maroon-dark/30 to-gold/15 sm:bg-gradient-to-r sm:from-charcoal/80 sm:via-maroon-dark/35 sm:to-gold/10" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-24">
          <div className="max-w-xl space-y-5 text-ivory animate-fade-up">
            <span className="inline-block px-3.5 py-1 bg-gold/25 border border-gold-light/60 backdrop-blur-xs text-[11px] sm:text-xs uppercase tracking-[0.26em] text-gold-light font-medium">
              {settings.brand_name} · {settings.brand_name_punjabi}
            </span>
            <h1 className="editorial-heading text-4xl sm:text-6xl lg:text-7xl font-medium leading-[1.03] tracking-wide">
              {settings.hero.heading}
            </h1>
            <p className="editorial-heading text-xl sm:text-2xl italic text-gold-light">
              {settings.hero.subtitle}
            </p>
            <p className="text-sm sm:text-base text-ivory/90 leading-relaxed max-w-md">
              {settings.hero.description}
            </p>
            <div className="pt-3 flex flex-wrap gap-3.5">
              <Link
                href={settings.hero.primary_cta_href}
                className="px-7 py-3.5 bg-gradient-to-r from-[#DFB14B] to-[#ECC874] text-charcoal hover:from-[#C99A3B] hover:to-[#DFB14B] transition-all text-xs uppercase tracking-[0.18em] font-semibold shadow-md"
              >
                {settings.hero.primary_cta_label}
              </Link>
              <Link
                href={settings.hero.secondary_cta_href}
                className="px-7 py-3.5 border border-gold-light/80 bg-charcoal/35 backdrop-blur-xs text-ivory hover:bg-maroon/75 transition-colors text-xs uppercase tracking-[0.18em] font-medium"
              >
                {settings.hero.secondary_cta_label}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* D. Shop by Category */}
      <section className="bg-sunlit-gold py-16 sm:py-24 border-b border-gold/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3 pb-12">
            <p className="text-[11px] uppercase tracking-[0.22em] text-maroon font-semibold">
              Curated Silhouettes
            </p>
            <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
              Find Your Perfect Pair
            </h2>
            <div className="w-20 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent mx-auto" />
            <p className="text-sm sm:text-base text-charcoal/80">
              A collection for every mood, moment and celebration.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-7">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/collections/${cat.slug}`}
                className="group block border border-gold/45 hover:border-maroon bg-ivory overflow-hidden shadow-xs hover:shadow-md transition-all"
              >
                <div className="aspect-[3/4] overflow-hidden bg-cream">
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                  />
                </div>
                <div className="p-4 sm:p-6 space-y-1.5 bg-gradient-to-b from-ivory to-cream/55 border-t border-gold/30">
                  <h3 className="editorial-heading text-xl sm:text-2xl font-medium group-hover:text-maroon transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-charcoal/75 line-clamp-2">
                    {cat.description}
                  </p>
                  <span className="inline-block pt-1 text-[11px] uppercase tracking-[0.18em] text-maroon font-semibold">
                    Shop Now →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* E. Bestselling Collection */}
      <section className="bg-golden-ribbon border-b border-gold/35 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10">
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.22em] text-maroon font-semibold">
                Signature Bestsellers · Demo Catalog Preview
              </p>
              <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
                The Loved Collection
              </h2>
              <p className="text-sm text-charcoal/80">
                Our most-loved expressions of Punjabi craftsmanship.
              </p>
            </div>
            <Link
              href="/bestsellers"
              className="self-start sm:self-auto px-6 py-3 border border-maroon bg-ivory/80 text-maroon text-xs uppercase tracking-[0.18em] font-medium hover:bg-maroon hover:text-ivory transition-colors"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {bestsellers.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* F. Brand Heritage Storytelling Section */}
      <section className="bg-ivory py-16 sm:py-24 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          <div className="lg:col-span-6 p-3 bg-gradient-to-br from-gold-light/40 via-cream to-gold/25 border border-gold/50">
            <div className="aspect-[3/4] sm:aspect-[4/5] overflow-hidden bg-cream">
              <img
                src={settings.heritage.image_url}
                alt="Traditional Punjabi jutti craft tools and silk threads"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark font-semibold">
              Our Heritage · Bareta, Mansa
            </p>
            <h2 className="editorial-heading text-3xl sm:text-5xl font-medium leading-tight">
              {settings.heritage.heading}
            </h2>
            <p className="editorial-heading text-xl sm:text-2xl italic text-maroon">
              {settings.heritage.lead}
            </p>
            <div className="space-y-4 text-sm sm:text-base text-charcoal/85 leading-relaxed">
              {settings.heritage.body_paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
            <p className="text-xs uppercase tracking-[0.18em] font-semibold text-maroon pt-1">
              {settings.heritage.closing_line}
            </p>
            <div className="pt-2">
              <Link
                href={settings.heritage.cta_href}
                className="inline-block px-7 py-3.5 bg-gradient-to-r from-[#842632] to-[#631A23] text-gold-light hover:from-[#631A23] hover:to-[#842632] transition-all text-xs uppercase tracking-[0.18em] font-medium shadow-sm"
              >
                {settings.heritage.cta_label}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* G. Shop by Occasion */}
      <section className="bg-sunlit-gold border-y border-gold/35 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3 pb-12">
            <p className="text-[11px] uppercase tracking-[0.22em] text-maroon font-semibold">
              Dressed for the Moment
            </p>
            <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
              Made for Every Celebration
            </h2>
            <div className="w-20 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent mx-auto" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {occasions.slice(0, 4).map((occ) => (
              <Link
                key={occ.id}
                href={`/collections/${occ.slug}`}
                className="group relative aspect-[3/4] overflow-hidden border border-gold/50 block shadow-sm"
              >
                <img
                  src={occ.image_url}
                  alt={occ.name}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-maroon-dark/20 to-gold/10" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-ivory space-y-1">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-gold-light font-medium">
                    {occ.subtitle}
                  </p>
                  <h3 className="editorial-heading text-2xl font-medium">
                    {occ.name}
                  </h3>
                  <span className="inline-block pt-1 text-[11px] uppercase tracking-[0.16em] text-gold-light underline underline-offset-4">
                    Explore Edit
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* H. New Arrivals */}
      <section className="bg-ivory py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-10">
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark font-semibold">
                Latest Releases
              </p>
              <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
                Fresh from Our Collection
              </h2>
            </div>
            <Link
              href="/new-arrivals"
              className="self-start sm:self-auto px-6 py-3 border border-gold bg-cream/60 text-charcoal text-xs uppercase tracking-[0.18em] font-medium hover:bg-maroon hover:text-ivory hover:border-maroon transition-colors"
            >
              View All New Arrivals
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* I. Punjabi Cultural Editorial Banner */}
      <section className="relative py-24 sm:py-32 overflow-hidden border-y-2 border-gold/50">
        <img
          src={settings.cultural_banner.image_url}
          alt="Punjabi Phulkari textile and traditional juttis"
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal/65 via-maroon-dark/45 to-charcoal/65" />
        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center text-ivory space-y-5">
          <p className="text-[11px] uppercase tracking-[0.26em] text-gold-light font-semibold">
            Rang · Riwayat · Hunar
          </p>
          <h2 className="editorial-heading text-3xl sm:text-6xl font-medium leading-tight">
            {settings.cultural_banner.heading}
          </h2>
          <p className="editorial-heading text-xl sm:text-2xl italic text-gold-light">
            {settings.cultural_banner.subtitle}
          </p>
          <div className="pt-2">
            <Link
              href={settings.cultural_banner.cta_href}
              className="inline-block px-8 py-3.5 bg-gradient-to-r from-[#DFB14B] to-[#ECC874] text-charcoal hover:from-[#C99A3B] hover:to-[#DFB14B] transition-all text-xs uppercase tracking-[0.18em] font-semibold shadow-md"
            >
              {settings.cultural_banner.cta_label}
            </Link>
          </div>
        </div>
      </section>

      {/* J. Why VIRSA GHAR? */}
      <section className="bg-sunlit-gold py-16 sm:py-24 border-b border-gold/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto pb-12 space-y-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-maroon font-semibold">
              The House Ethos
            </p>
            <h2 className="editorial-heading text-3xl sm:text-4xl font-medium">
              Why VIRSA GHAR?
            </h2>
            <div className="w-20 h-[2px] bg-gradient-to-r from-transparent via-gold to-transparent mx-auto" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {whyItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-7 bg-ivory/90 border border-gold/45 shadow-xs space-y-3 text-center"
                >
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gold-light/80 to-gold/40 border border-gold/60 mx-auto flex items-center justify-center">
                    <Icon
                      className="w-5 h-5 text-maroon"
                      strokeWidth={1.6}
                    />
                  </div>
                  <h3 className="editorial-heading text-2xl font-medium">
                    {item.title}
                  </h3>
                  <p className="text-sm text-charcoal/80 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* K. Instagram Section */}
      <section className="bg-ivory py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-3 pb-10">
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark font-semibold">
              @virsaghar
            </p>
            <h2 className="editorial-heading text-3xl sm:text-5xl font-medium">
              A LITTLE MORE VIRSA
            </h2>
            <p className="text-sm text-charcoal/80">
              Follow our journey, discover new collections and get inspired by Punjabi style.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {settings.instagram_posts.slice(0, 6).map((post) => (
              <a
                key={post.id}
                href={post.link_url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-square bg-cream border border-gold/40 overflow-hidden block"
              >
                <img
                  src={post.image_url}
                  alt={post.caption}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-maroon/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-3 text-center">
                  <Instagram className="w-5 h-5 text-gold-light" />
                </div>
              </a>
            ))}
          </div>

          <div className="text-center pt-8">
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-7 py-3.5 border border-gold bg-cream/60 text-charcoal text-xs uppercase tracking-[0.18em] font-medium hover:bg-maroon hover:text-ivory hover:border-maroon transition-colors"
            >
              <Instagram className="w-4 h-4" />
              <span>FOLLOW US ON INSTAGRAM</span>
            </a>
          </div>
        </div>
      </section>

      {/* L. Customer Reviews */}
      <ReviewsSection reviews={reviews} />

      {/* Recently Viewed (when populated) */}
      <RecentlyViewedStrip />

      {/* M. Newsletter Section */}
      <NewsletterSection />
    </div>
  );
}
