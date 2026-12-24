import type { Metadata } from "next";
import Link from "next/link";
import { getSiteSettings } from "@/lib/settings";
import { FaqAccordionClient } from "@/components/FaqAccordionClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers about sizing, order tracking, delivery, Cash on Delivery, exchanges and jutti care at VIRSA GHAR.",
};

export default async function FaqsPage() {
  const settings = await getSiteSettings();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="space-y-2">
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
          Help Centre
        </p>
        <h1 className="editorial-heading text-4xl sm:text-5xl font-medium">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-charcoal/75">
          Answers to common questions on sizing, Indian shipping timelines, payments, exchanges, and jutti care.
        </p>
      </div>

      <FaqAccordionClient faqs={settings.faqs} />

      <div className="p-6 bg-cream border border-beige flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-charcoal/85">
          Still have a question about a specific pair or order?
        </p>
        <Link
          href="/contact"
          className="px-6 py-2.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em] text-center hover:bg-maroon transition-colors"
        >
          Contact Customer Care
        </Link>
      </div>
    </div>
  );
}
