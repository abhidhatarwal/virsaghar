import React from "react";
import Link from "next/link";

export function PolicyPageView({
  eyebrow,
  title,
  content,
}: {
  eyebrow: string;
  title: string;
  content: string;
}) {
  const blocks = content.split("\n\n").filter(Boolean);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div className="space-y-2 border-b border-beige pb-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
          {eyebrow}
        </p>
        <h1 className="editorial-heading text-4xl sm:text-5xl font-medium">
          {title}
        </h1>
      </div>

      <div className="space-y-5 text-sm sm:text-base text-charcoal/85 leading-relaxed">
        {blocks.map((block, idx) => {
          if (block.startsWith("## ")) {
            return (
              <h2 key={idx} className="editorial-heading text-2xl font-medium text-charcoal pt-2">
                {block.replace("## ", "")}
              </h2>
            );
          }
          return <p key={idx}>{block}</p>;
        })}
      </div>

      <div className="pt-6 border-t border-beige text-xs text-charcoal/70 flex items-center justify-between">
        <span>Editable from Admin Dashboard → Content & Policies</span>
        <Link href="/contact" className="text-maroon underline">
          Questions? Contact Support
        </Link>
      </div>
    </div>
  );
}
