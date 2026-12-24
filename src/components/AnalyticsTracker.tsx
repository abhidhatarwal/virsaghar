"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { flushAnalyticsQueue, trackEvent } from "@/lib/track";

function inferSection(el: HTMLElement): string {
  const marked = el.closest<HTMLElement>("[data-section]");
  if (marked?.dataset.section) return marked.dataset.section;
  if (el.closest("header")) return "Header & Navigation";
  if (el.closest("footer")) return "Footer";
  if (el.closest("aside")) return "Drawer / Filter Sidebar";

  const sec = el.closest("section");
  if (sec) {
    const heading = sec.querySelector("h1, h2");
    const text = heading?.textContent?.replace(/\s+/g, " ").trim();
    if (text) return text.slice(0, 60);
  }
  return "Page Content";
}

function inferLabel(el: HTMLElement): string {
  const custom = el.dataset.trackLabel || el.getAttribute("aria-label");
  if (custom) return custom.replace(/\s+/g, " ").trim().slice(0, 100);

  const text = el.innerText || el.textContent || "";
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned) return cleaned.slice(0, 100);

  const imgAlt = el.querySelector("img")?.getAttribute("alt");
  if (imgAlt) return imgAlt.slice(0, 100);

  return el.tagName.toLowerCase();
}

export function AnalyticsTracker() {
  const pathname = usePathname() || "/";
  const activeStartRef = useRef<number>(Date.now());
  const accumulatedMsRef = useRef<number>(0);
  const maxScrollRef = useRef<number>(0);
  const currentPathRef = useRef<string>(pathname);
  const leaveSentRef = useRef<boolean>(false);

  // Page view + active dwell time + scroll depth tracker
  useEffect(() => {
    if (pathname.startsWith("/admin") || pathname.startsWith("/api")) {
      return;
    }

    currentPathRef.current = pathname;
    activeStartRef.current = Date.now();
    accumulatedMsRef.current = 0;
    maxScrollRef.current = 0;
    leaveSentRef.current = false;

    const computeScrollPct = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const totalHeight = doc.scrollHeight - window.innerHeight;
      if (totalHeight <= 0) {
        maxScrollRef.current = 100;
        return;
      }
      const pct = Math.min(100, Math.max(0, Math.round(((scrollTop + 40) / (totalHeight + 40)) * 100)));
      if (pct > maxScrollRef.current) maxScrollRef.current = pct;
    };

    computeScrollPct();
    trackEvent({
      event_type: "page_view",
      path: pathname,
    });

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        accumulatedMsRef.current += Math.max(0, Date.now() - activeStartRef.current);
        activeStartRef.current = Date.now();
      } else {
        activeStartRef.current = Date.now();
      }
    };

    const sendLeave = () => {
      if (leaveSentRef.current) return;
      leaveSentRef.current = true;
      const activeTail =
        document.visibilityState === "visible"
          ? Math.max(0, Date.now() - activeStartRef.current)
          : 0;
      const totalMs = accumulatedMsRef.current + activeTail;
      if (totalMs >= 500 || maxScrollRef.current > 0) {
        trackEvent(
          {
            event_type: "page_leave",
            path: currentPathRef.current,
            duration_ms: totalMs,
            scroll_pct: maxScrollRef.current,
          },
          true
        );
      } else {
        flushAnalyticsQueue();
      }
    };

    window.addEventListener("scroll", computeScrollPct, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", sendLeave);

    return () => {
      window.removeEventListener("scroll", computeScrollPct);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", sendLeave);
      sendLeave();
    };
  }, [pathname]);

  // Delegated click heatmap tracker across storefront
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const path = window.location.pathname || "/";
      if (path.startsWith("/admin") || path.startsWith("/api")) return;

      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest<HTMLElement>("a, button, [data-track]");
      if (!interactive) return;
      if (interactive.dataset.noTrack === "true") return;

      const hrefAttr =
        interactive instanceof HTMLAnchorElement ? interactive.getAttribute("href") || "" : "";

      if (hrefAttr.includes("wa.me") || hrefAttr.includes("whatsapp.com")) {
        trackEvent({
          event_type: "whatsapp_click",
          path,
          section: inferSection(interactive),
          label: "WhatsApp Assistance",
          target_url: hrefAttr.slice(0, 200),
        });
        return;
      }

      const label = inferLabel(interactive);
      if (!label) return;

      trackEvent({
        event_type: "click",
        path,
        section: inferSection(interactive),
        label,
        target_url: hrefAttr.slice(0, 200),
      });
    };

    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
