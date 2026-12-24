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
      <div className="space-y-2 border-b border-charcoal/15 pb-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark font-medium">
          {eyebrow}
        </p>
        <h1 className="editorial-heading text-4xl sm:text-5xl font-medium text-charcoal">
          {title}
        </h1>
      </div>

      <div className="space-y-5 text-sm sm:text-base text-charcoal/85 leading-relaxed">
        {blocks.map((block, idx) => {
          const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
          if (lines.length === 0) return null;

          if (lines.every((l) => l.startsWith("- "))) {
            return (
              <ul key={idx} className="list-disc pl-5 space-y-2">
                {lines.map((item, i) => (
                  <li key={i}>{item.slice(2)}</li>
                ))}
              </ul>
            );
          }

          if (block.startsWith("## ")) {
            const cleanHeading = block.replace(/^##\s+/, "").trim();
            return (
              <h2
                key={idx}
                className="editorial-heading text-2xl sm:text-3xl font-medium text-charcoal pt-3 border-t border-charcoal/10"
              >
                {cleanHeading}
              </h2>
            );
          }

          return <p key={idx}>{block}</p>;
        })}
      </div>

      <div className="pt-6 border-t border-charcoal/15 text-xs text-charcoal/70 flex flex-wrap items-center justify-between gap-3">
        <span>VIRSA GHAR · Customer Care &amp; Policies</span>
        <Link
          href="/contact"
          className="text-maroon underline underline-offset-4 hover:text-maroon-dark"
        >
          Need assistance? Contact Support →
        </Link>
      </div>
    </div>
  );
}
