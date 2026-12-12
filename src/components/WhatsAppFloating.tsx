"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { useStore } from "./StoreProvider";

export function WhatsAppFloating() {
  const { settings } = useStore();
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;

  const cleanWa = settings.whatsapp_number.replace(/[^\d]/g, "");
  if (!cleanWa) return null;

  return (
    <a
      href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
        "Sat Sri Akal VIRSA GHAR, I would like assistance with a Punjabi jutti order."
      )}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Shopping Assistance"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-charcoal text-ivory border border-gold/50 shadow-lg hover:bg-maroon transition-colors text-xs uppercase tracking-[0.14em]"
    >
      <MessageCircle className="w-4 h-4 text-gold" />
      <span className="hidden sm:inline">Assistance</span>
    </a>
  );
}
