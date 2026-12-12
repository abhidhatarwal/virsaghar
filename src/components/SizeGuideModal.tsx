"use client";

import React from "react";
import { X } from "lucide-react";
import { useStore } from "./StoreProvider";

export function SizeGuideModal() {
  const { isSizeGuideOpen, setSizeGuideOpen, settings } = useStore();
  if (!isSizeGuideOpen) return null;

  const cleanWa = settings.whatsapp_number.replace(/[^\d]/g, "");

  return (
    <div
      className="fixed inset-0 z-50 bg-charcoal/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="VIRSA GHAR Size Guide"
    >
      <div className="bg-ivory border border-beige max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl space-y-6 relative">
        <button
          type="button"
          aria-label="Close size guide"
          onClick={() => setSizeGuideOpen(false)}
          className="absolute top-4 right-4 p-2 text-charcoal/70 hover:text-charcoal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-2 pr-8">
          <p className="text-[11px] uppercase tracking-[0.2em] text-gold-dark">
            Sizing & Fit Assistance
          </p>
          <h2 className="editorial-heading text-3xl font-medium">
            Punjabi Jutti Size Guide
          </h2>
        </div>

        {!settings.size_chart_verified && (
          <div className="p-3.5 bg-cream border border-gold/50 text-xs text-charcoal/85 leading-relaxed">
            <strong>Store Setup Notice:</strong> Exact centimetre measurements below are marked for
            brand verification in Admin Settings. Please verify your final workshop mould measurements
            before publishing live sizing commitments.
          </div>
        )}

        <div className="space-y-3 text-sm text-charcoal/85 leading-relaxed">
          <h3 className="text-xs uppercase tracking-[0.16em] font-semibold text-charcoal">
            How to Measure Your Feet at Home
          </h3>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>Place a blank sheet of paper flat on a hard floor against a wall.</li>
            <li>Stand straight with your heel lightly touching the wall.</li>
            <li>Mark the tip of your longest toe on the paper and measure the distance in centimetres.</li>
            <li>Measure both feet and use the longer measurement to select your Indian size.</li>
          </ol>
        </div>

        <div className="overflow-x-auto border border-beige">
          <table className="w-full text-sm text-left">
            <thead className="bg-cream border-b border-beige text-xs uppercase tracking-[0.14em]">
              <tr>
                <th className="py-3 px-4">Indian Size</th>
                <th className="py-3 px-4">UK Size</th>
                <th className="py-3 px-4">EU Size</th>
                <th className="py-3 px-4">Foot Length (cm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige">
              {settings.size_chart.map((row) => (
                <tr key={row.in_size} className="hover:bg-cream/40">
                  <td className="py-2.5 px-4 font-medium">{row.in_size}</td>
                  <td className="py-2.5 px-4">{row.uk_size}</td>
                  <td className="py-2.5 px-4">{row.eu_size}</td>
                  <td className="py-2.5 px-4 text-charcoal/75">{row.foot_length_cm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-beige text-xs">
          <p className="text-charcoal/75">
            Between sizes or unsure about wide feet? Reach out for personalized sizing guidance.
          </p>
          <a
            href={`https://wa.me/${cleanWa}?text=${encodeURIComponent("Hello VIRSA GHAR, I need help choosing my Punjabi jutti size.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 bg-maroon text-ivory uppercase tracking-[0.14em] text-center whitespace-nowrap hover:bg-maroon-dark transition-colors"
          >
            WhatsApp Size Help
          </a>
        </div>
      </div>
    </div>
  );
}
