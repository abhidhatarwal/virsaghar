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
  const isStaff = Boolean(user && (user.role === "admin" || user.department));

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

  const isTopHome = isHome && !scrolled && !shopOpen && !mobileMenuOpen;

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Slim Sindoor Maroon Announcement Strip */}
      {settings.announcements.length > 0 && (
        <div className="bg-maroon-dark text-gold-light text-[10px] sm:text-[11px] tracking-[0.2em] uppercase py-2 px-4 text-center border-b border-gold/30">
          <p className="truncate font-medium">
            {settings.announcements[announcementIdx]}
          </p>
        </div>
      )}

      {/* Main Architectural Navigation */}
      <div
        className={`transition-colors duration-300 border-b ${
          isTopHome
            ? "bg-ivory/95 backdrop-blur-sm border-charcoal/15 text-charcoal"
            : "bg-ivory border-charcoal/15 text-charcoal"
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
              <Menu className="w-5 h-5" strokeWidth={1.6} />
            </button>
          </div>

          {/* Left Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-8 text-[11px] tracking-[0.18em] uppercase font-medium">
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
                <span>{settings.nav.shop_label}</span>
                <ChevronDown className="w-3 h-3" />
              </button>

              {shopOpen && (
                <div className="absolute left-0 top-full pt-2 w-64 z-50">
                  <div className="bg-ivory border border-charcoal/15 shadow-lg py-5 px-6 grid gap-2">
                    <p className="text-[10px] tracking-[0.22em] text-gold-dark uppercase pb-2 border-b border-charcoal/10">
                      {settings.nav.shop_dropdown_title}
                    </p>
                    {settings.shop_dropdown_links.map((item) => (
                      <Link
                        key={item.href + item.label}
                        href={item.href}
                        className="text-xs tracking-[0.12em] uppercase text-charcoal hover:text-maroon py-1 transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/collections/heritage"
              className="hover:text-maroon transition-colors py-2 underline-offset-4 hover:underline"
            >
              {settings.nav.collections_label}
            </Link>
            <Link
              href="/our-story"
              className="hover:text-maroon transition-colors py-2 underline-offset-4 hover:underline"
            >
              {settings.nav.story_label}
            </Link>
          </nav>

          {/* Centre Brand Lockup (Seamless Crest + Typography) */}
          <Link
            href="/"
            className="flex items-center gap-2.5 sm:gap-3 group mx-auto lg:mx-0"
            aria-label="VIRSA GHAR Home"
          >
            <img
              src={settings.logo_url}
              alt={`${settings.brand_name} Crest`}
              className="h-11 w-11 sm:h-12 sm:w-12 object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <div className="text-center sm:text-left leading-tight">
              <span className="block editorial-heading text-lg sm:text-[26px] font-semibold tracking-[0.16em] text-charcoal group-hover:text-maroon transition-colors">
                {settings.brand_name}
              </span>
              <span className="block gurmukhi-text text-[11px] sm:text-xs text-maroon font-medium tracking-wide">
                {settings.brand_name_punjabi}
              </span>
            </div>
          </Link>

          {/* Right Utility Icons */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              aria-label="Search products"
              onClick={() => setSearchOpen(true)}
              className="p-2 text-charcoal hover:text-maroon transition-colors"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </button>

            <Link
              href={isStaff ? "/admin" : "/account"}
              aria-label={isStaff ? "Admin Portal" : "Account"}
              title={isStaff ? `Admin Portal (${user?.full_name})` : "Account"}
              className="p-1.5 sm:p-2 text-charcoal hover:text-maroon transition-colors inline-flex items-center gap-1"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {isStaff && (
                <span className="hidden md:inline text-[10px] uppercase tracking-[0.14em] font-semibold text-maroon">
                  Admin
                </span>
              )}
            </Link>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative p-2 text-charcoal hover:text-maroon transition-colors"
            >
              <Heart className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-maroon text-ivory text-[9px] flex items-center justify-center font-medium">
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
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.5} />
              {cartCount > 0 && (
                <span className="absolute top-1 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-charcoal text-ivory text-[9px] flex items-center justify-center font-medium">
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
          <div className="relative w-80 max-w-[85vw] bg-ivory h-full overflow-y-auto p-6 flex flex-col justify-between border-r border-charcoal/15">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-charcoal/15">
                <div>
                  <p className="editorial-heading text-xl font-semibold tracking-[0.14em]">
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
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold-dark pb-2">
                  Shop Juttis
                </p>
                {settings.shop_dropdown_links.map((item) => (
                  <Link
                    key={item.href + item.label}
                    href={item.href}
                    className="block py-2 text-sm tracking-wide text-charcoal hover:text-maroon border-b border-charcoal/10"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="pt-2 space-y-2 text-sm">
                <Link href="/collections/heritage" className="block py-2 font-medium">
                  {settings.nav.collections_label}
                </Link>
                <Link href="/our-story" className="block py-2 font-medium">
                  {settings.nav.story_label}
                </Link>
                <Link href="/track-order" className="block py-2 font-medium">
                  {settings.nav.track_label}
                </Link>
                <Link href="/size-guide" className="block py-2 font-medium">
                  {settings.nav.size_guide_label}
                </Link>
                <Link href="/contact" className="block py-2 font-medium">
                  {settings.nav.contact_label}
                </Link>
              </div>
            </div>

            <div className="pt-6 border-t border-charcoal/15 space-y-3">
              <Link
                href={isStaff ? "/admin" : "/account"}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2 text-xs uppercase tracking-[0.15em] font-medium ${
                  isStaff ? "text-maroon" : "text-charcoal"
                }`}
              >
                <User className="w-4 h-4" />
                <span>
                  {isStaff
                    ? `Admin Portal (${user?.full_name})`
                    : user
                      ? `Account (${user.full_name})`
                      : "Sign In / Register"}
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
