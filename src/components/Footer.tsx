"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Instagram, Mail, Phone } from "lucide-react";
import { useStore } from "./StoreProvider";

export function Footer() {
  const { settings } = useStore();
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  const cleanWa = settings.whatsapp_number.replace(/[^\d]/g, "");

  return (
    <footer className="bg-cream border-t border-charcoal/15 text-charcoal">
      <div className="phulkari-rule" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-charcoal/15">
          {/* Brand Summary */}
          <div className="col-span-2 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={settings.logo_url}
                alt={`${settings.brand_name} Crest`}
                className="h-11 w-11 object-contain"
              />
              <div>
                <p className="editorial-heading text-xl font-semibold tracking-[0.14em]">
                  {settings.brand_name}
                </p>
                <p className="gurmukhi-text text-xs text-maroon font-medium">
                  {settings.brand_name_punjabi}
                </p>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-charcoal/80 max-w-md leading-relaxed">
              {settings.footer.description}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-charcoal/80">
              <a
                href={`mailto:${settings.support_email}`}
                className="inline-flex items-center gap-1.5 hover:text-maroon transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{settings.support_email}</span>
              </a>
              <a
                href={`https://wa.me/${cleanWa}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-maroon transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{settings.whatsapp_number}</span>
              </a>
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-maroon transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>{settings.footer.instagram_handle}</span>
              </a>
            </div>
            {settings.show_business_address && (
              <p className="text-xs text-charcoal/70">{settings.business_address}</p>
            )}
            {settings.show_gst_details && settings.gst_number && (
              <p className="text-xs text-charcoal/70">GSTIN: {settings.gst_number}</p>
            )}
          </div>

          {/* Support & Sizing (Non-repetitive utility links) */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-charcoal/70">
              {settings.footer.care_heading}
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-charcoal/85">
              <li><Link href="/track-order" className="hover:text-maroon transition-colors">Track Your Order</Link></li>
              <li><Link href="/size-guide" className="hover:text-maroon transition-colors">Size Guide</Link></li>
              <li><Link href="/faqs" className="hover:text-maroon transition-colors">FAQs</Link></li>
              <li><Link href="/contact" className="hover:text-maroon transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          {/* Legal & Policies */}
          <div className="space-y-2.5">
            <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-charcoal/70">
              Policies
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-charcoal/85">
              <li><Link href="/shipping-policy" className="hover:text-maroon transition-colors">Shipping Policy</Link></li>
              <li><Link href="/return-exchange-policy" className="hover:text-maroon transition-colors">Return &amp; Exchange</Link></li>
              <li><Link href="/refund-policy" className="hover:text-maroon transition-colors">Refund Policy</Link></li>
              <li><Link href="/cancellation-policy" className="hover:text-maroon transition-colors">Cancellation Policy</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-maroon transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms-conditions" className="hover:text-maroon transition-colors">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Currency + Payments + Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-charcoal/75">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span>© {new Date().getFullYear()} {settings.brand_name}. {settings.footer.rights_text}</span>
            <span>·</span>
            <span>{settings.currency} ({settings.currency_symbol})</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {settings.footer.payment_badges.map((badge) => (
              <span
                key={badge}
                className="px-2 py-0.5 border border-charcoal/15 bg-ivory text-[10px] tracking-[0.12em] uppercase text-charcoal/80"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
