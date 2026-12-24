"use client";

import React, { useEffect, useRef, useState } from "react";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * Fast, lightweight GPU scroll reveal (no perspective/rotateX raster stutter).
 * Pre-triggers 180px before entering the viewport so content glides cleanly into place.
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

    if (prefersReducedMotion()) {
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
      { threshold: 0.01, rootMargin: "0px 0px 180px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cappedDelay = Math.min(delay, 90);
  const hiddenTransform =
    direction === "up"
      ? "translate3d(0, 12px, 0)"
      : direction === "left"
      ? "translate3d(-12px, 0, 0)"
      : direction === "right"
      ? "translate3d(12px, 0, 0)"
      : "translate3d(0, 0, 0)";

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0.01,
        transform: visible ? "translate3d(0, 0, 0)" : hiddenTransform,
        transition: `opacity 340ms cubic-bezier(0.22, 1, 0.36, 1) ${cappedDelay}ms, transform 360ms cubic-bezier(0.22, 1, 0.36, 1) ${cappedDelay}ms`,
        willChange: visible ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

/**
 * Smooth hover-lift surface for editorial photography frames.
 */
export function Atelier3DFrame({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
}) {
  return (
    <div
      className={`transform-gpu transition-transform duration-300 ease-out hover:-translate-y-1 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Pure GPU scroll-synced vertical glide (no perspective/rotateX lag).
 */
export function ParallaxImage({
  src,
  alt,
  className = "",
  speed = 0.06,
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  speed?: number;
  eager?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const wrap = wrapRef.current;
      const img = imgRef.current;
      if (!wrap || !img) return;
      const rect = wrap.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.bottom < -100 || rect.top > vh + 100) return;
      const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
      const shift = Math.max(-16, Math.min(16, progress * speed * 240));
      img.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) scale(1.06)`;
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
        ref={imgRef}
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        className="w-full h-full object-cover will-change-transform transform-gpu"
        style={{ transform: "translate3d(0, 0, 0) scale(1.06)" }}
      />
    </div>
  );
}
