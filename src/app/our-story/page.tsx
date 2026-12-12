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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pb-16 border-b border-beige">
          <div className="lg:col-span-6 aspect-[3/4] border border-beige bg-cream overflow-hidden">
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
            <p>
              At VIRSA GHAR, we celebrate Punjabi words and traditions that carry meaning across
              generations — <em>Virsa</em> (heritage), <em>Rang</em> (colour),{" "}
              <em>Riwayat</em> (tradition) and <em>Hunar</em> (skill).
            </p>
            <p className="text-xs uppercase tracking-[0.18em] font-semibold text-maroon pt-2">
              {settings.heritage.closing_line}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-14">
          <div className="p-7 bg-cream border border-beige space-y-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-gold-dark">
              Origin
            </p>
            <h2 className="editorial-heading text-2xl">Bareta, Mansa</h2>
            <p className="text-sm text-charcoal/80 leading-relaxed">
              Inspired by Bareta village in Mansa district, Punjab — a town long celebrated for
              traditional Punjabi jutti artistry.
            </p>
          </div>
          <div className="p-7 bg-cream border border-beige space-y-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-gold-dark">
              Philosophy
            </p>
            <h2 className="editorial-heading text-2xl">Authentic Restraint</h2>
            <p className="text-sm text-charcoal/80 leading-relaxed">
              Traditional yet contemporary. Refined silhouettes designed to pair effortlessly with
              both festive ensembles and everyday wardrobes.
            </p>
          </div>
          <div className="p-7 bg-cream border border-beige space-y-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-gold-dark">
              Transparency
            </p>
            <h2 className="editorial-heading text-2xl">Verified Provenance</h2>
            <p className="text-sm text-charcoal/80 leading-relaxed">
              Every pair&apos;s sourcing, material and workshop origin details are individually
              configured per SKU in our catalog so customers receive accurate information.
            </p>
          </div>
        </div>

        <div className="text-center pt-14">
          <Link
            href="/shop"
            className="inline-block px-8 py-4 bg-charcoal text-ivory hover:bg-maroon transition-colors text-xs uppercase tracking-[0.18em]"
          >
            Explore All Juttis
          </Link>
        </div>
      </section>
    </div>
  );
}
