"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * Smooth luxury scroll-reveal wrapper using IntersectionObserver.
 * Animates opacity, subtle vertical glide, and optional image settle.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: "up" | "left" | "right" | "fade";
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -48px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hiddenTransform =
    direction === "up"
      ? "translate3d(0, 26px, 0)"
      : direction === "left"
      ? "translate3d(-24px, 0, 0)"
      : direction === "right"
      ? "translate3d(24px, 0, 0)"
      : "translate3d(0, 0, 0)";

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translate3d(0, 0, 0)" : hiddenTransform,
        transition: `opacity 900ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 900ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
        willChange: visible ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

/**
 * Animated golden hairline divider that draws across smoothly on scroll entry.
 */
export function SilkRule({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDrawn(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <div
        className="h-px bg-gradient-to-r from-transparent via-gold/75 to-transparent origin-center"
        style={{
          transform: drawn ? "scaleX(1)" : "scaleX(0.08)",
          opacity: drawn ? 1 : 0,
          transition:
            "transform 1100ms cubic-bezier(0.22, 1, 0.36, 1), opacity 900ms ease-out",
        }}
      />
    </div>
  );
}

/**
 * Subtle continuous scroll parallax container for editorial photography.
 */
export function ParallaxImage({
  src,
  alt,
  className = "",
  speed = 0.08,
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  speed?: number;
  eager?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      const centerProgress = (rect.top + rect.height / 2 - vh / 2) / vh;
      const shift = Math.max(-24, Math.min(24, centerProgress * speed * 220));
      setOffset(shift);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [speed]);

  return (
    <div ref={wrapRef} className={`relative overflow-hidden ${className}`}>
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        className="w-full h-full object-cover will-change-transform"
        style={{
          transform: `translate3d(0, ${offset.toFixed(2)}px, 0) scale(1.07)`,
          transition: "transform 120ms linear",
        }}
      />
    </div>
  );
}
