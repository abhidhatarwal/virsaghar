import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getSiteSettings } from "@/lib/settings";
import { Atelier3DFrame, ParallaxImage, Reveal } from "@/components/ScrollMotion";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Story — Rooted in Bareta, Mansa, Punjab",
  description:
    "Discover the story and cultural inspiration behind VIRSA GHAR (ਵਿਰਸਾ ਘਰ) — A Legacy in Every Step.",
};

const PUNJABI_LEXICON = [
  {
    gurmukhi: "ਵਿਰਸਾ",
    word: "Virsa",
    meaning: "Heritage passed down through generations of Punjabi families.",
  },
  {
    gurmukhi: "ਰੰਗ",
    word: "Rang",
    meaning: "The deep crimson, ivory, emerald, and antique gold palette of celebration.",
  },
  {
    gurmukhi: "ਰਵਾਇਤ",
    word: "Riwayat",
    meaning: "Quiet continuity — silhouettes worn for weddings and everyday poise alike.",
  },
  {
    gurmukhi: "ਹੁਨਰ",
    word: "Hunar",
    meaning: "Patience in stitchwork, phulkari geometry, tilla work, and balanced finish.",
  },
];

export default async function OurStoryPage() {
  const settings = await getSiteSettings();
  const story = settings.website_pages.our_story;

  return (
    <div className="bg-ivory">
      {/* Split Story Opening */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
        <div className="grid lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="animate-hero-rise text-[11px] uppercase tracking-[0.24em] text-maroon font-semibold flex items-center gap-2.5">
              <span>{settings.brand_name}</span>
              <span className="text-charcoal/30">·</span>
              <span className="gurmukhi-text normal-case tracking-normal text-sm">
                {settings.brand_name_punjabi}
              </span>
            </p>
            <h1 className="animate-hero-rise-delay-1 editorial-heading text-3xl sm:text-5xl xl:text-[54px] font-medium leading-[1.06] text-charcoal">
              {settings.heritage.heading}
            </h1>
            <p className="animate-hero-rise-delay-2 editorial-heading italic text-xl sm:text-2xl text-maroon">
              {settings.tagline}
            </p>
            <p className="animate-hero-rise-delay-3 text-xs sm:text-base text-charcoal/80 max-w-lg leading-relaxed">
              {story.punjabi_paragraph}
            </p>
          </div>

          <div className="lg:col-span-6">
            <Atelier3DFrame>
              <div className="p-1.5 sm:p-2.5 bg-parchment border border-gold/55 shadow-sm">
                <ParallaxImage
                  src={settings.heritage.image_url}
                  alt="Traditional Punjabi jutti craft inspiration"
                  className="aspect-[16/10] sm:aspect-[4/3] bg-cream"
                  speed={0.05}
                  eager
                />
              </div>
            </Atelier3DFrame>
          </div>
        </div>
      </section>

      {/* Editorial Pull-Quote & Narrative */}
      <section className="bg-parchment border-y border-charcoal/15 py-10 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="grid lg:grid-cols-12 gap-6 lg:gap-12 items-start">
            <div className="lg:col-span-5 lg:border-r lg:border-charcoal/15 lg:pr-8 space-y-3">
              <p className="text-[10px] uppercase tracking-[0.24em] text-gold-dark font-semibold">
                {settings.heritage.eyebrow}
              </p>
              <blockquote className="editorial-heading italic text-2xl sm:text-4xl text-maroon leading-snug">
                &ldquo;{settings.heritage.lead}&rdquo;
              </blockquote>
              <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-charcoal pt-2">
                {settings.heritage.closing_line}
              </p>
            </div>

            <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-charcoal/85 leading-relaxed">
              {settings.heritage.body_paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Four Pillars of the Story (Admin Editable) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {story.pillars.map((pillar, idx) => (
            <Reveal
              key={idx}
              delay={idx * 40}
              className="p-6 sm:p-7 bg-ivory border border-charcoal/15 hover:border-gold transition-colors space-y-2.5"
            >
              <p className="text-[10px] uppercase tracking-[0.22em] text-gold-dark font-semibold">
                {pillar.eyebrow}
              </p>
              <h2 className="editorial-heading text-2xl sm:text-3xl font-medium text-charcoal">
                {pillar.title}
              </h2>
              <p className="text-xs sm:text-sm text-charcoal/80 leading-relaxed">
                {pillar.text}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Punjabi Cultural Lexicon Band */}
      <section className="bg-maroon-dark text-ivory border-y border-gold/30 py-9 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {PUNJABI_LEXICON.map((item, idx) => (
              <Reveal key={item.word} delay={idx * 30} className="space-y-1.5">
                <div className="flex items-baseline gap-2.5">
                  <span className="gurmukhi-text text-lg sm:text-xl text-gold-light font-medium">
                    {item.gurmukhi}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.2em] text-gold-light/85">
                    {item.word}
                  </span>
                </div>
                <p className="text-xs text-ivory/80 leading-relaxed">
                  {item.meaning}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Closing Showcase & CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <Reveal className="bg-parchment border border-charcoal/15 grid md:grid-cols-12 items-stretch overflow-hidden">
          <div className="md:col-span-5 relative aspect-[16/10] md:aspect-auto min-h-[220px] bg-cream">
            <img
              src={settings.cultural_banner.image_url}
              alt="Punjabi Phulkari textiles and heritage footwear"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center space-y-4">
            <p className="text-[10px] uppercase tracking-[0.24em] text-maroon font-semibold">
              {settings.cultural_banner.eyebrow}
            </p>
            <h2 className="editorial-heading text-2xl sm:text-4xl font-medium text-charcoal leading-tight">
              {settings.cultural_banner.heading}
            </h2>
            <p className="editorial-heading italic text-lg sm:text-xl text-maroon">
              {settings.cultural_banner.subtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                href="/shop"
                className="px-7 py-3 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.2em] font-medium"
              >
                {story.cta_label}
              </Link>
              <Link
                href={settings.cultural_banner.cta_href}
                className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] font-medium text-charcoal hover:text-maroon underline underline-offset-8 decoration-gold/70"
              >
                <span>{settings.cultural_banner.cta_label}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
