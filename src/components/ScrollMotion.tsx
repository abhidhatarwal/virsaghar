"use client";

import React, { useEffect, useRef, useState } from "react";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * Crisp 3D perspective scroll-reveal wrapper.
 * Pre-triggers 90px below the fold so content never pops in late or feels sluggish.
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
      { threshold: 0.04, rootMargin: "0px 0px 90px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cappedDelay = Math.min(delay, 180);

  const hiddenTransform =
    direction === "up"
      ? "perspective(1100px) rotateX(5deg) translate3d(0, 18px, 0) scale(0.985)"
      : direction === "left"
      ? "perspective(1100px) rotateY(4deg) translate3d(-18px, 0, 0) scale(0.988)"
      : direction === "right"
      ? "perspective(1100px) rotateY(-4deg) translate3d(18px, 0, 0) scale(0.988)"
      : "perspective(1100px) translate3d(0, 10px, 0) scale(0.99)";

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? "perspective(1100px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0) scale(1)"
          : hiddenTransform,
        transformOrigin: "center bottom",
        transition: `opacity 540ms cubic-bezier(0.16, 1, 0.3, 1) ${cappedDelay}ms, transform 620ms cubic-bezier(0.16, 1, 0.3, 1) ${cappedDelay}ms`,
        willChange: visible ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

/**
 * Interactive 3D tilt & sheen surface for hero & featured lookbook imagery.
 */
export function Atelier3DFrame({
  children,
  className = "",
  intensity = 6,
}: {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<number>(0);
  const target = useRef({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const current = useRef({ rx: 0, ry: 0, gx: 50, gy: 50 });

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let mounted = true;

    const tick = () => {
      if (!mounted) return;
      const t = target.current;
      const c = current.current;
      const ease = 0.14;
      c.rx += (t.rx - c.rx) * ease;
      c.ry += (t.ry - c.ry) * ease;
      c.gx += (t.gx - c.gx) * ease;
      c.gy += (t.gy - c.gy) * ease;

      const el = ref.current;
      if (el) {
        el.style.transform = `perspective(1200px) rotateX(${c.rx.toFixed(3)}deg) rotateY(${c.ry.toFixed(3)}deg) scale(${t.active ? 1.012 : 1})`;
        el.style.setProperty("--sheen-x", `${c.gx.toFixed(1)}%`);
        el.style.setProperty("--sheen-y", `${c.gy.toFixed(1)}%`);
      }

      if (
        Math.abs(t.rx - c.rx) > 0.01 ||
        Math.abs(t.ry - c.ry) > 0.01 ||
        t.active
      ) {
        frameRef.current = window.requestAnimationFrame(tick);
      } else {
        frameRef.current = 0;
      }
    };

    const startLoop = () => {
      if (!frameRef.current) {
        frameRef.current = window.requestAnimationFrame(tick);
      }
    };

    const el = ref.current;
    if (!el) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      target.current = {
        rx: (0.5 - py) * intensity,
        ry: (px - 0.5) * intensity,
        gx: px * 100,
        gy: py * 100,
        active: true,
      };
      startLoop();
    };

    const onLeave = () => {
      target.current = { rx: 0, ry: 0, gx: 50, gy: 50, active: false };
      startLoop();
    };

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      mounted = false;
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, [intensity]);

  return (
    <div
      ref={ref}
      className={`relative transform-gpu transition-shadow duration-300 ${className}`}
      style={{ transformStyle: "preserve-3d" }}
    >
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300"
        style={{
          background:
            "radial-gradient(circle 340px at var(--sheen-x, 50%) var(--sheen-y, 50%), rgba(255, 248, 226, 0.14), transparent 70%)",
        }}
      />
    </div>
  );
}

/**
 * Animated golden hairline divider that draws cleanly on scroll entry.
 */
export function SilkRule({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      setDrawn(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setDrawn(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px 60px 0px" }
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
          transform: drawn ? "scaleX(1)" : "scaleX(0.15)",
          opacity: drawn ? 1 : 0,
          transition:
            "transform 680ms cubic-bezier(0.16, 1, 0.3, 1), opacity 500ms ease-out",
        }}
      />
    </div>
  );
}

/**
 * High-framerate smoothed lerp scroll parallax + subtle 3D depth for editorial photos.
 * Zero CSS transition lag — purely RAF interpolated.
 */
export function ParallaxImage({
  src,
  alt,
  className = "",
  speed = 0.12,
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
    let currentY = 0;
    let currentRx = 0;
    let targetY = 0;
    let targetRx = 0;
    let active = true;

    const computeTarget = () => {
      const wrap = wrapRef.current;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
      const clamped = Math.max(-1.2, Math.min(1.2, progress));
      targetY = clamped * speed * 190;
      targetRx = -clamped * 2.4;
    };

    const loop = () => {
      if (!active) return;
      currentY += (targetY - currentY) * 0.16;
      currentRx += (targetRx - currentRx) * 0.16;

      if (imgRef.current) {
        imgRef.current.style.transform = `perspective(1000px) translate3d(0, ${currentY.toFixed(
          2
        )}px, 0) rotateX(${currentRx.toFixed(2)}deg) scale(1.09)`;
      }

      if (
        Math.abs(targetY - currentY) > 0.08 ||
        Math.abs(targetRx - currentRx) > 0.02
      ) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        rafId = 0;
      }
    };

    const onScroll = () => {
      computeTarget();
      if (!rafId) rafId = window.requestAnimationFrame(loop);
    };

    computeTarget();
    currentY = targetY;
    currentRx = targetRx;
    if (imgRef.current) {
      imgRef.current.style.transform = `perspective(1000px) translate3d(0, ${currentY.toFixed(
        2
      )}px, 0) rotateX(${currentRx.toFixed(2)}deg) scale(1.09)`;
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      active = false;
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
      />
    </div>
  );
}
