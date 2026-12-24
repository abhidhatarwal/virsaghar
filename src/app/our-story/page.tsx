import type { Metadata } from "next";
import Link from "next/link";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Our Story — Rooted in Bareta, Mansa, Punjab",
  description:
    "Discover the story and cultural inspiration behind VIRSA GHAR (ਵਿਰਸਾ ਘਰ) — A Legacy in Every Step.",
};

export default async function OurStoryPage() {
  const settings = await getSiteSettings();
  const story = settings.website_pages.our_story;

  return (
    <div className="bg-ivory">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="max-w-3xl space-y-4 pb-12">
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
            {settings.brand_name} · {settings.brand_name_punjabi}
          </p>
          <h1 className="editorial-heading text-4xl sm:text-6xl font-medium leading-tight">
            {settings.heritage.heading}
          </h1>
          <p className="editorial-heading text-2xl italic text-maroon">
            {settings.tagline}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pb-16 border-b border-charcoal/15">
          <div className="lg:col-span-6 aspect-[3/4] border border-charcoal/15 bg-cream overflow-hidden">
            <img
              src={settings.heritage.image_url}
              alt="Traditional Punjabi jutti craft inspiration"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 space-y-5 text-base text-charcoal/85 leading-relaxed">
            <p className="editorial-heading text-2xl text-charcoal">
              {settings.heritage.lead}
            </p>
            {settings.heritage.body_paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
            <p>{story.punjabi_paragraph}</p>
            <p className="text-xs uppercase tracking-[0.18em] font-semibold text-maroon pt-2">
              {settings.heritage.closing_line}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-14">
          {story.pillars.map((pillar, idx) => (
            <div key={idx} className="p-7 bg-cream border border-charcoal/15 space-y-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-gold-dark">
                {pillar.eyebrow}
              </p>
              <h2 className="editorial-heading text-2xl">{pillar.title}</h2>
              <p className="text-sm text-charcoal/80 leading-relaxed">
                {pillar.text}
              </p>
            </div>
          ))}
        </div>

        <div className="text-center pt-14">
          <Link
            href="/shop"
            className="inline-block px-8 py-4 bg-charcoal text-ivory hover:bg-maroon transition-colors text-xs uppercase tracking-[0.18em]"
          >
            {story.cta_label}
          </Link>
        </div>
      </section>
    </div>
  );
}
