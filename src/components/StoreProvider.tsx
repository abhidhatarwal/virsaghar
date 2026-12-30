"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  DepartmentKey,
  ProductWithDetails,
  SiteSettings,
  StaffCapability,
  UserRole,
} from "@/lib/types";
import { trackEvent } from "@/lib/track";

export interface CartItem {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  colourName: string;
  size: string;
  priceInr: number;
  originalPriceInr: number | null;
  imageUrl: string;
  quantity: number;
  maxStock: number;
}

export interface AuthUser {
  id: string;
  email: string;
  phone: string | null;
  full_name: string;
  role: UserRole;
  department?: DepartmentKey | null;
  job_title?: string;
  reports_to_email?: string;
  capabilities?: StaffCapability[];
}

interface ToastState {
  message: string;
  showCartCta?: boolean;
}

interface StoreContextValue {
  settings: SiteSettings;
  user: AuthUser | null;
  authChecked: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (item: CartItem) => void;
  updateCartQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  isInWishlist: (productId: string) => boolean;
  recentlyViewed: ProductWithDetails[];
  trackProductView: (product: ProductWithDetails) => void;
  recentSearches: string[];
  addSearchTerm: (term: string) => void;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  quickViewProduct: ProductWithDetails | null;
  setQuickViewProduct: (product: ProductWithDetails | null) => void;
  isSizeGuideOpen: boolean;
  setSizeGuideOpen: (open: boolean) => void;
  showToast: (message: string, showCartCta?: boolean) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = "virsa_cart_v1";
const WISHLIST_KEY = "virsa_wishlist_v1";
const RECENT_VIEWED_KEY = "virsa_recent_viewed_v1";
const RECENT_SEARCH_KEY = "virsa_recent_searches_v1";

export function StoreProvider({
  children,
  initialSettings,
}: {
  children: React.ReactNode;
  initialSettings: SiteSettings;
}) {
  const [settings] = useState<SiteSettings>(initialSettings);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<ProductWithDetails[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isCartOpen, setCartOpen] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProductState] = useState<ProductWithDetails | null>(null);
  const [isSizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const setQuickViewProduct = useCallback((product: ProductWithDetails | null) => {
    setQuickViewProductState(product);
    if (product) {
      trackEvent({
        event_type: "quick_view",
        path: typeof window !== "undefined" ? window.location.pathname : "/",
        product_id: product.id,
        product_name: product.name,
        category_slug: product.category_slug || "",
      });
    }
  }, []);

  const showToast = useCallback((message: string, showCartCta = false) => {
    setToast({ message, showCartCta });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Hydrate browser storage
  useEffect(() => {
    try {
      const c = localStorage.getItem(CART_KEY);
      if (c) setCart(JSON.parse(c) as CartItem[]);
      const w = localStorage.getItem(WISHLIST_KEY);
      if (w) setWishlistIds(JSON.parse(w) as string[]);
      const rv = localStorage.getItem(RECENT_VIEWED_KEY);
      if (rv) setRecentlyViewed(JSON.parse(rv) as ProductWithDetails[]);
      const rs = localStorage.getItem(RECENT_SEARCH_KEY);
      if (rs) setRecentSearches(JSON.parse(rs) as string[]);
    } catch {
      // ignore invalid localStorage
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { user: AuthUser | null };
      setUser(data.user);

      if (data.user) {
        // Merge guest wishlist with server account wishlist
        let guestIds: string[] = [];
        try {
          const w = localStorage.getItem(WISHLIST_KEY);
          if (w) guestIds = JSON.parse(w) as string[];
        } catch {
          guestIds = [];
        }

        if (guestIds.length > 0) {
          const mergeRes = await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mergeIds: guestIds }),
          });
          if (mergeRes.ok) {
            const mData = (await mergeRes.json()) as { productIds: string[] };
            setWishlistIds(mData.productIds);
            localStorage.setItem(WISHLIST_KEY, JSON.stringify(mData.productIds));
          }
        } else {
          const wRes = await fetch("/api/wishlist");
          if (wRes.ok) {
            const wData = (await wRes.json()) as { productIds: string[] };
            setWishlistIds(wData.productIds);
          }
        }
      }
    } catch {
      // ignore network fetch failure
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onAuthChanged = () => {
      void refreshUser();
    };
    window.addEventListener("virsa-auth-changed", onAuthChanged);
    window.addEventListener("focus", onAuthChanged);
    return () => {
      window.removeEventListener("virsa-auth-changed", onAuthChanged);
      window.removeEventListener("focus", onAuthChanged);
    };
  }, [refreshUser]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    showToast("Signed out safely.");
  }, [showToast]);

  const persistCart = (next: CartItem[]) => {
    setCart(next);
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.variantId === item.variantId);
        let next: CartItem[];
        if (idx >= 0) {
          const updatedQty = Math.min(item.maxStock, prev[idx].quantity + item.quantity);
          next = prev.map((entry, i) =>
            i === idx ? { ...entry, quantity: updatedQty, maxStock: item.maxStock } : entry
          );
        } else {
          next = [...prev, { ...item, quantity: Math.min(item.maxStock, item.quantity) }];
        }
        try {
          localStorage.setItem(CART_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      trackEvent({
        event_type: "add_to_cart",
        path: typeof window !== "undefined" ? window.location.pathname : "/",
        product_id: item.productId,
        product_name: item.name,
        label: `Size ${item.size} · ${item.colourName}`,
        metadata: { size: item.size, colour: item.colourName, priceInr: item.priceInr },
      });
      showToast(`Added ${item.name} (Size ${item.size}) to your bag.`, true);
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((variantId: string, quantity: number) => {
    setCart((prev) => {
      const next =
        quantity <= 0
          ? prev.filter((i) => i.variantId !== variantId)
          : prev.map((i) =>
              i.variantId === variantId
                ? { ...i, quantity: Math.min(i.maxStock, Math.max(1, quantity)) }
                : i
            );
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => {
      const next = prev.filter((i) => i.variantId !== variantId);
      try {
        localStorage.setItem(CART_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    persistCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists
        ? wishlistIds.filter((id) => id !== productId)
        : [productId, ...wishlistIds];

      setWishlistIds(next);
      try {
        localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }

      if (user) {
        if (exists) {
          await fetch(`/api/wishlist?productId=${encodeURIComponent(productId)}`, {
            method: "DELETE",
          });
        } else {
          await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          });
        }
      }

      trackEvent({
        event_type: exists ? "wishlist_remove" : "wishlist_add",
        path: typeof window !== "undefined" ? window.location.pathname : "/",
        product_id: productId,
      });

      showToast(exists ? "Removed from Wishlist." : "Saved to your Wishlist.");
    },
    [wishlistIds, user, showToast]
  );

  const isInWishlist = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const trackProductView = useCallback((product: ProductWithDetails) => {
    trackEvent({
      event_type: "product_view",
      path: typeof window !== "undefined" ? window.location.pathname : `/products/${product.slug}`,
      product_id: product.id,
      product_name: product.name,
      category_slug: product.category_slug || "",
    });
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      const next = [product, ...filtered].slice(0, 8);
      try {
        localStorage.setItem(RECENT_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const addSearchTerm = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    trackEvent({
      event_type: "search",
      path: typeof window !== "undefined" ? window.location.pathname : "/search",
      label: clean,
    });
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        6
      );
      try {
        localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cart.reduce((acc, item) => acc + item.priceInr * item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        settings,
        user,
        authChecked,
        refreshUser,
        logout,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        wishlistIds,
        toggleWishlist,
        isInWishlist,
        recentlyViewed,
        trackProductView,
        recentSearches,
        addSearchTerm,
        isCartOpen,
        setCartOpen,
        isSearchOpen,
        setSearchOpen,
        quickViewProduct,
        setQuickViewProduct,
        isSizeGuideOpen,
        setSizeGuideOpen,
        showToast,
      }}
    >
      {children}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-charcoal text-ivory px-5 py-3 shadow-xl border border-gold/40 flex items-center gap-4 text-sm animate-fade-up max-w-[92vw]"
        >
          <span>{toast.message}</span>
          {toast.showCartCta && (
            <button
              type="button"
              onClick={() => {
                setToast(null);
                setCartOpen(true);
              }}
              className="text-gold font-medium underline underline-offset-4 whitespace-nowrap hover:text-ivory transition-colors"
            >
              View Bag
            </button>
          )}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
