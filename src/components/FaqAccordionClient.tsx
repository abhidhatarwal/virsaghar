"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { FAQItem } from "@/lib/types";

export function FaqAccordionClient({ faqs }: { faqs: FAQItem[] }) {
  const [openId, setOpenId] = useState<string>(faqs[0]?.id || "");

  return (
    <div className="divide-y divide-beige border-y border-beige">
      {faqs.map((faq) => {
        const isOpen = openId === faq.id;
        return (
          <div key={faq.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? "" : faq.id)}
              className="w-full py-5 flex items-center justify-between gap-4 text-left"
            >
              <div>
                <span className="text-[10px] uppercase tracking-[0.16em] text-gold-dark block pb-0.5">
                  {faq.category}
                </span>
                <span className="editorial-heading text-xl sm:text-2xl font-medium">
                  {faq.question}
                </span>
              </div>
              <ChevronDown
                className={`w-5 h-5 shrink-0 transition-transform ${
                  isOpen ? "rotate-180 text-maroon" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="pb-5 text-sm sm:text-base text-charcoal/80 leading-relaxed max-w-3xl">
                {faq.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
