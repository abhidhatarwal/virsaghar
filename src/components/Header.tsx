"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useStore } from "./StoreProvider";

export function Header() {
  const {
    settings,
    cartCount,
    wishlistIds,
    user,
    setCartOpen,
    setSearchOpen,
  } = useStore();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isAdminRoute = pathname.startsWith("/admin");

  const [scrolled, setScrolled] = useState(false);
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [shopOpen, setShopOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (settings.announcements.length <= 1) return;
    const interval = setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % settings.announcements.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [settings.announcements.length]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setShopOpen(false);
  }, [pathname]);

  if (isAdminRoute) return null;

  const isTransparent = isHome && !scrolled && !shopOpen && !mobileMenuOpen;

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Slim Announcement Bar */}
      {settings.announcements.length > 0 && (
        <div className="bg-royal-band text-gold-light text-[11px] sm:text-xs tracking-[0.16em] uppercase py-2 px-4 text-center border-b border-gold/40">
          <p className="truncate font-medium">
            {settings.announcements[announcementIdx]}
          </p>
        </div>
      )}

      {/* Main Navigation */}
      <div
        className={`transition-colors duration-300 border-b ${
          isTransparent
            ? "bg-gradient-to-r from-[#FDF9EE]/90 via-[#F9ECCB]/88 to-[#FDF9EE]/90 backdrop-blur-md border-gold/35 text-charcoal"
            : "bg-gradient-to-r from-[#FDF9EE] via-[#F9ECCB]/65 to-[#FDF9EE] border-gold/40 text-charcoal shadow-sm"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          {/* Mobile Hamburger */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 text-charcoal hover:text-maroon transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Left Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-8 text-xs tracking-[0.16em] uppercase font-medium">
            <div
              className="relative"
              onMouseEnter={() => setShopOpen(true)}
              onMouseLeave={() => setShopOpen(false)}
            >
              <button
                type="button"
                aria-expanded={shopOpen}
                onClick={() => setShopOpen((prev) => !prev)}
                className="flex items-center gap-1 py-2 hover:text-maroon transition-colors"
              >
                <span>Shop</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {shopOpen && (
                <div className="absolute left-0 top-full pt-2 w-64 z-50">
                  <div className="bg-ivory border border-beige shadow-xl py-4 px-5 grid gap-2">
                    <p className="text-[10px] tracking-[0.2em] text-gold-dark uppercase pb-1 border-b border-beige">
                      Categories & Edits
                    </p>
                    {settings.shop_dropdown_links.map((item) => (
                      <Link
                        key={item.href + item.label}
                        href={item.href}
                        className="text-xs tracking-[0.1em] uppercase text-charcoal hover:text-maroon py-1 transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link href="/collections/heritage" className="hover:text-maroon transition-colors py-2">
              Collections
            </Link>
            <Link href="/our-story" className="hover:text-maroon transition-colors py-2">
              Our Story
            </Link>
          </nav>

          {/* Centre Brand Identity */}
          <Link
            href="/"
            className="flex items-center gap-2.5 sm:gap-3 group mx-auto lg:mx-0"
            aria-label="VIRSA GHAR Home"
          >
            <img
              src={settings.logo_url}
              alt={`${settings.brand_name} Crest`}
              className="h-11 w-11 sm:h-13 sm:w-13 object-contain drop-shadow-[0_2px_4px_rgba(38,35,31,0.14)] group-hover:scale-105 transition-transform"
            />
            <div className="text-center sm:text-left leading-tight">
              <span className="block editorial-heading text-lg sm:text-2xl font-semibold tracking-[0.14em] text-charcoal group-hover:text-maroon transition-colors">
                {settings.brand_name}
              </span>
              <span className="block gurmukhi-text text-[11px] sm:text-xs text-maroon font-medium tracking-wide">
                {settings.brand_name_punjabi}
              </span>
            </div>
          </Link>

          {/* Right Utility Icons */}
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              aria-label="Search products"
              onClick={() => setSearchOpen(true)}
              className="p-2 text-charcoal hover:text-maroon transition-colors"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>

            <Link
              href={user?.role === "admin" ? "/admin" : "/account"}
              aria-label="Account"
              className="p-2 text-charcoal hover:text-maroon transition-colors hidden sm:inline-flex"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </Link>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative p-2 text-charcoal hover:text-maroon transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-maroon text-ivory text-[10px] flex items-center justify-center font-medium">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              aria-label="Open shopping bag"
              onClick={() => setCartOpen(true)}
              className="relative p-2 -mr-1 text-charcoal hover:text-maroon transition-colors"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {cartCount > 0 && (
                <span className="absolute top-1 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-charcoal text-ivory text-[10px] flex items-center justify-center font-medium">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-charcoal/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-ivory h-full overflow-y-auto p-6 flex flex-col justify-between border-r border-beige">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-beige">
                <div>
                  <p className="editorial-heading text-xl font-semibold tracking-[0.12em]">
                    {settings.brand_name}
                  </p>
                  <p className="gurmukhi-text text-xs text-maroon">
                    {settings.brand_name_punjabi}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 text-charcoal hover:text-maroon"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-5 space-y-1">
                <p className="text-[10px] tracking-[0.2em] uppercase text-gold-dark pb-2">
                  Shop Juttis
                </p>
                {settings.shop_dropdown_links.map((item) => (
                  <Link
                    key={item.href + item.label}
                    href={item.href}
                    className="block py-2 text-sm tracking-wide text-charcoal hover:text-maroon border-b border-beige/50"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="pt-2 space-y-2 text-sm">
                <Link href="/collections/heritage" className="block py-2 font-medium">
                  Heritage Collections
                </Link>
                <Link href="/our-story" className="block py-2 font-medium">
                  Our Story
                </Link>
                <Link href="/track-order" className="block py-2 font-medium">
                  Track Your Order
                </Link>
                <Link href="/size-guide" className="block py-2 font-medium">
                  Size Guide
                </Link>
                <Link href="/contact" className="block py-2 font-medium">
                  Contact Us
                </Link>
              </div>
            </div>

            <div className="pt-6 border-t border-beige space-y-3">
              <Link
                href={user ? "/account" : "/account"}
                className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] font-medium text-charcoal"
              >
                <User className="w-4 h-4" />
                <span>{user ? `Account (${user.full_name})` : "Sign In / Register"}</span>
              </Link>
              {user?.role === "admin" && (
                <Link
                  href="/admin"
                  className="block text-xs uppercase tracking-[0.15em] text-maroon font-medium"
                >
                  Admin Dashboard →
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
