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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-charcoal/15">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3.5">
              <img
                src={settings.logo_url}
                alt={`${settings.brand_name} Crest`}
                className="h-14 w-14 object-contain"
              />
              <div>
                <p className="editorial-heading text-2xl font-semibold tracking-[0.14em]">
                  {settings.brand_name}
                </p>
                <p className="gurmukhi-text text-xs text-maroon font-medium">
                  {settings.brand_name_punjabi}
                </p>
              </div>
            </div>
            <p className="editorial-heading italic text-base text-maroon">
              {settings.tagline}
            </p>
            <p className="text-sm text-charcoal/80 max-w-sm leading-relaxed">
              Inspired by the traditional Punjabi jutti legacy of Bareta village, Mansa, Punjab.
              Rooted in culture, styled for modern wardrobes across India.
            </p>
            <div className="pt-1 flex items-center gap-4">
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-charcoal hover:text-maroon transition-colors underline underline-offset-4"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>@virsaghar</span>
              </a>
            </div>
          </div>

          {/* Shop Links */}
          <div className="space-y-3">
            <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-charcoal/70">
              Shop
            </h3>
            <ul className="space-y-2 text-sm text-charcoal/85">
              <li><Link href="/shop" className="hover:text-maroon transition-colors">All Juttis</Link></li>
              <li><Link href="/new-arrivals" className="hover:text-maroon transition-colors">New Arrivals</Link></li>
              <li><Link href="/bestsellers" className="hover:text-maroon transition-colors">Bestsellers</Link></li>
              <li><Link href="/collections/wedding" className="hover:text-maroon transition-colors">Wedding Collection</Link></li>
              <li><Link href="/collections/festive" className="hover:text-maroon transition-colors">Festive Collection</Link></li>
              <li><Link href="/collections/everyday" className="hover:text-maroon transition-colors">Everyday Collection</Link></li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="space-y-3">
            <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-charcoal/70">
              Customer Care
            </h3>
            <ul className="space-y-2 text-sm text-charcoal/85">
              <li><Link href="/contact" className="hover:text-maroon transition-colors">Contact Us</Link></li>
              <li><Link href="/faqs" className="hover:text-maroon transition-colors">FAQs</Link></li>
              <li><Link href="/shipping-policy" className="hover:text-maroon transition-colors">Shipping Policy</Link></li>
              <li><Link href="/return-exchange-policy" className="hover:text-maroon transition-colors">Return & Exchange Policy</Link></li>
              <li><Link href="/refund-policy" className="hover:text-maroon transition-colors">Refund Policy</Link></li>
              <li><Link href="/track-order" className="hover:text-maroon transition-colors">Track Your Order</Link></li>
              <li><Link href="/size-guide" className="hover:text-maroon transition-colors">Size Guide</Link></li>
            </ul>
          </div>

          {/* About & Contact */}
          <div className="space-y-3">
            <h3 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-charcoal/70">
              About & Contact
            </h3>
            <ul className="space-y-2 text-sm text-charcoal/85">
              <li><Link href="/our-story" className="hover:text-maroon transition-colors">Our Story</Link></li>
              <li><Link href="/collections/heritage" className="hover:text-maroon transition-colors">Our Heritage</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-maroon transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms-conditions" className="hover:text-maroon transition-colors">Terms & Conditions</Link></li>
              <li><Link href="/cancellation-policy" className="hover:text-maroon transition-colors">Cancellation Policy</Link></li>
            </ul>
            <div className="pt-2 space-y-1.5 text-xs text-charcoal/80">
              <a
                href={`mailto:${settings.support_email}`}
                className="flex items-center gap-2 hover:text-maroon"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{settings.support_email}</span>
              </a>
              <a
                href={`https://wa.me/${cleanWa}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-maroon"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>WhatsApp: {settings.whatsapp_number}</span>
              </a>
              {settings.show_business_address && (
                <p className="text-charcoal/70 pt-1">{settings.business_address}</p>
              )}
              {settings.show_gst_details && settings.gst_number && (
                <p className="text-charcoal/70">GSTIN: {settings.gst_number}</p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Bar: Currency + Payments + Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-charcoal/75">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span>© {new Date().getFullYear()} {settings.brand_name}. All rights reserved.</span>
            <span>·</span>
            <span>Currency: India ({settings.currency} {settings.currency_symbol})</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {["UPI", "Visa", "Mastercard", "RuPay", "NetBanking"].map((badge) => (
              <span
                key={badge}
                className="px-2.5 py-1 border border-charcoal/15 bg-ivory text-[10px] tracking-[0.14em] uppercase text-charcoal/80"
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
