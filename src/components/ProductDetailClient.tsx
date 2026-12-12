"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  Ruler,
  Star,
  ZoomIn,
} from "lucide-react";
import type { ProductWithDetails, Review } from "@/lib/types";
import { useStore } from "./StoreProvider";
import { ProductCard } from "./ProductCard";

export function ProductDetailClient({
  product,
  reviews,
  relatedProducts,
  similarProducts,
}: {
  product: ProductWithDetails;
  reviews: Review[];
  relatedProducts: ProductWithDetails[];
  similarProducts: ProductWithDetails[];
}) {
  const router = useRouter();
  const {
    settings,
    user,
    addToCart,
    toggleWishlist,
    isInWishlist,
    setSizeGuideOpen,
    trackProductView,
    recentlyViewed,
    showToast,
  } = useStore();

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const uniqueColours = Array.from(
    new Map(product.variants.map((v) => [v.colour_name, v.colour_hex])).entries()
  );
  const [selectedColour, setSelectedColour] = useState(
    uniqueColours[0]?.[0] || ""
  );
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState("");
  const [addedConfirm, setAddedConfirm] = useState(false);

  // Back in stock state
  const [notifyVariantId, setNotifyVariantId] = useState<string | null>(null);
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifyMsg, setNotifyMsg] = useState("");

  // Accordion open state
  const [openSection, setOpenSection] = useState<string>("desc");

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewStatus, setReviewStatus] = useState("");

  useEffect(() => {
    trackProductView(product);
  }, [product, trackProductView]);

  const images =
    product.images.length > 0
      ? product.images
      : [
          {
            id: "fallback",
            product_id: product.id,
            url: "/images/demo/prod-maroon-phulkari.jpg",
            alt_text: product.name,
            view_type: "main" as const,
            sort_order: 0,
          },
        ];

  const colourVariants = product.variants.filter(
    (v) => v.colour_name === selectedColour
  );
  const selectedVariant = colourVariants.find((v) => v.size === selectedSize);

  const discountPct =
    product.original_price_inr && product.original_price_inr > product.selling_price_inr
      ? Math.round(
          ((product.original_price_inr - product.selling_price_inr) /
            product.original_price_inr) *
            100
        )
      : 0;

  const validateAndBuildCartItem = () => {
    if (!selectedVariant) {
      setSizeError("Please select your Indian footwear size before continuing.");
      return null;
    }
    if (selectedVariant.stock_quantity < 1) {
      setSizeError("This size is currently out of stock.");
      return null;
    }
    return {
      variantId: selectedVariant.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      colourName: selectedVariant.colour_name,
      size: selectedVariant.size,
      priceInr: product.selling_price_inr,
      originalPriceInr: product.original_price_inr,
      imageUrl: images[0].url,
      quantity: Math.min(quantity, selectedVariant.stock_quantity),
      maxStock: selectedVariant.stock_quantity,
    };
  };

  const handleAddToCart = () => {
    const item = validateAndBuildCartItem();
    if (!item) return;
    addToCart(item);
    setAddedConfirm(true);
  };

  const handleBuyNow = () => {
    const item = validateAndBuildCartItem();
    if (!item) return;
    addToCart(item);
    router.push("/checkout");
  };

  const handleBackInStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyVariantId) return;
    const res = await fetch("/api/back-in-stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: product.id,
        variantId: notifyVariantId,
        email: notifyEmail,
      }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    setNotifyMsg(data.message || data.error || "Request recorded.");
    if (res.ok) setNotifyEmail("");
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewStatus("");
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: product.id,
        rating: reviewRating,
        reviewText,
      }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    setReviewStatus(data.message || data.error || "");
    if (res.ok) {
      setReviewText("");
      showToast("Review submitted for verification.");
    }
  };

  const accordions = [
    { id: "desc", title: "Product Description", body: product.description },
    {
      id: "craft",
      title: "Craftsmanship & Details",
      body:
        product.craftsmanship_details ||
        "Detailed finishing inspired by Punjabi jutti traditions.",
    },
    {
      id: "care",
      title: "Material & Care",
      body:
        product.material_care ||
        "Keep dry and store in your breathable VIRSA GHAR dust pouch.",
    },
    {
      id: "fit",
      title: "Size & Fit",
      body: product.size_fit_notes || "Standard Indian footwear sizing (3–10).",
    },
    {
      id: "shipping",
      title: "Shipping Information",
      body: `Standard delivery: ₹${settings.standard_shipping_inr} (${settings.delivery_estimate_standard}). Express delivery: ₹${settings.express_shipping_inr} (${settings.delivery_estimate_express}).`,
    },
    {
      id: "returns",
      title: "Returns & Exchanges",
      body: settings.exchange_conditions,
    },
  ];

  const oosVariants = colourVariants.filter((v) => v.stock_quantity === 0);
  const filteredRecent = recentlyViewed.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-24 sm:pb-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-charcoal/65 pb-6 flex flex-wrap gap-2">
        <Link href="/" className="hover:text-maroon">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-maroon">Shop</Link>
        {product.category_slug && (
          <>
            <span>/</span>
            <Link href={`/collections/${product.category_slug}`} className="hover:text-maroon">
              {product.category_name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-charcoal">{product.name}</span>
      </nav>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14">
        {/* Left Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div
            className="relative aspect-[3/4] bg-cream border border-beige overflow-hidden select-none"
            onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchStartX === null) return;
              const dx = e.changedTouches[0].clientX - touchStartX;
              if (dx > 40) {
                setActiveImageIdx((i) => (i - 1 + images.length) % images.length);
              } else if (dx < -40) {
                setActiveImageIdx((i) => (i + 1) % images.length);
              }
              setTouchStartX(null);
            }}
          >
            <img
              src={images[activeImageIdx].url}
              alt={images[activeImageIdx].alt_text || product.name}
              onClick={() => setZoomed((z) => !z)}
              className={`w-full h-full object-cover transition-transform duration-300 cursor-zoom-in ${
                zoomed ? "scale-150 cursor-zoom-out" : ""
              }`}
            />

            <button
              type="button"
              aria-label="Toggle image zoom"
              onClick={() => setZoomed((z) => !z)}
              className="absolute top-4 right-4 p-2.5 bg-ivory/90 border border-beige text-charcoal hover:text-maroon"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() =>
                    setActiveImageIdx((i) => (i - 1 + images.length) % images.length)
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-ivory/85 border border-beige text-charcoal hover:text-maroon"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => setActiveImageIdx((i) => (i + 1) % images.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-ivory/85 border border-beige text-charcoal hover:text-maroon"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnails */}
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
            {images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => {
                  setActiveImageIdx(idx);
                  setZoomed(false);
                }}
                className={`aspect-[3/4] border overflow-hidden ${
                  activeImageIdx === idx
                    ? "border-maroon ring-1 ring-maroon"
                    : "border-beige opacity-75 hover:opacity-100"
                }`}
              >
                <img
                  src={img.url}
                  alt={img.alt_text || `${product.name} thumbnail ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right Info */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 border-b border-beige pb-5">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-gold-dark">
              <span>{product.category_name || "Punjabi Jutti"}</span>
              <span>SKU: {product.sku}</span>
            </div>
            <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
              {product.name}
            </h1>
            {product.is_demo && (
              <span className="inline-block px-2.5 py-0.5 bg-cream border border-beige text-[10px] uppercase tracking-[0.16em] text-charcoal/75">
                Demo Product Preview — Replaceable Photography
              </span>
            )}
            <div className="flex items-baseline gap-3 pt-2">
              <span className="text-2xl font-semibold">
                ₹{product.selling_price_inr.toLocaleString("en-IN")}
              </span>
              {product.original_price_inr &&
                product.original_price_inr > product.selling_price_inr && (
                  <>
                    <span className="text-base line-through text-charcoal/45">
                      ₹{product.original_price_inr.toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs uppercase tracking-[0.14em] text-maroon font-semibold">
                      Save {discountPct}%
                    </span>
                  </>
                )}
            </div>
            <p className="text-xs text-charcoal/65">
              {settings.tax_included_in_price
                ? "Inclusive of all taxes."
                : "Taxes calculated at checkout."}{" "}
              · {product.total_stock > 0 ? "In Stock" : "Currently Out of Stock"}
            </p>
          </div>

          <p className="text-sm text-charcoal/85 leading-relaxed">
            {product.short_description}
          </p>

          {/* Colour Selector */}
          <div className="space-y-2.5">
            <p className="text-xs uppercase tracking-[0.16em] font-medium">
              Colour: <span className="text-maroon">{selectedColour}</span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {uniqueColours.map(([name, hex]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setSelectedColour(name);
                    setSelectedSize(null);
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 border text-xs ${
                    selectedColour === name
                      ? "border-charcoal bg-cream font-medium"
                      : "border-beige hover:border-maroon"
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-beige"
                    style={{ backgroundColor: hex }}
                  />
                  <span>{name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Size Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.16em] font-medium">
                Select Size (Indian)
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs text-maroon underline underline-offset-4"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>Size Guide</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {colourVariants.map((v) => {
                const oos = v.stock_quantity === 0;
                const active = selectedSize === v.size;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={oos}
                    onClick={() => {
                      setSelectedSize(v.size);
                      setSizeError("");
                      setQuantity(1);
                    }}
                    className={`py-2.5 text-sm border transition-colors ${
                      oos
                        ? "border-beige/50 text-charcoal/30 line-through cursor-not-allowed bg-cream/40"
                        : active
                          ? "border-charcoal bg-charcoal text-ivory font-medium"
                          : "border-beige hover:border-maroon"
                    }`}
                  >
                    {v.size}
                  </button>
                );
              })}
            </div>

            {selectedVariant && selectedVariant.stock_quantity > 0 && selectedVariant.stock_quantity <= 4 && (
              <p className="text-xs text-maroon">
                Only {selectedVariant.stock_quantity} pair(s) remaining in Size{" "}
                {selectedVariant.size}.
              </p>
            )}

            {sizeError && (
              <p role="alert" className="text-xs text-maroon font-medium">
                {sizeError}
              </p>
            )}
          </div>

          {/* Quantity + Purchase Buttons */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-beige bg-cream">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3 hover:text-maroon"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-medium">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity((q) =>
                      selectedVariant ? Math.min(selectedVariant.stock_quantity, q + 1) : q + 1
                    )
                  }
                  className="p-3 hover:text-maroon"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 py-3.5 bg-charcoal text-ivory hover:bg-maroon transition-colors text-xs uppercase tracking-[0.18em] font-medium"
              >
                ADD TO CART
              </button>

              <button
                type="button"
                aria-label="Add to wishlist"
                onClick={() => void toggleWishlist(product.id)}
                className="p-3.5 border border-beige hover:border-maroon"
              >
                <Heart
                  className={`w-4 h-4 ${
                    isInWishlist(product.id) ? "fill-maroon text-maroon" : ""
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={handleBuyNow}
              className="w-full py-3.5 bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.18em] font-medium"
            >
              BUY NOW
            </button>

            {addedConfirm && (
              <div className="p-3.5 bg-cream border border-beige flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Check className="w-4 h-4 text-maroon" /> Added to your shopping bag.
                </span>
                <div className="flex items-center gap-3">
                  <Link href="/cart" className="text-maroon underline font-medium">
                    View Cart
                  </Link>
                  <Link href="/shop" className="text-charcoal/80 underline">
                    Continue Shopping
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Back in Stock Alert for Out-of-Stock Sizes */}
          {oosVariants.length > 0 && (
            <div className="p-4 bg-cream border border-beige space-y-3">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-charcoal">
                <Bell className="w-4 h-4 text-maroon" />
                <span>Notify Me When Size Restocks</span>
              </div>
              <form onSubmit={handleBackInStock} className="space-y-2.5">
                <div className="flex gap-2">
                  <select
                    required
                    value={notifyVariantId || ""}
                    onChange={(e) => setNotifyVariantId(e.target.value)}
                    className="px-3 py-2 bg-ivory border border-beige text-xs"
                  >
                    <option value="">Select OOS Size</option>
                    {oosVariants.map((v) => (
                      <option key={v.id} value={v.id}>
                        Size {v.size} ({v.colour_name})
                      </option>
                    ))}
                  </select>
                  <input
                    type="email"
                    required
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    placeholder="Your email"
                    className="flex-1 px-3 py-2 bg-ivory border border-beige text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-charcoal text-ivory text-[11px] uppercase tracking-[0.14em]"
                  >
                    Notify
                  </button>
                </div>
                {notifyMsg && <p className="text-xs text-maroon">{notifyMsg}</p>}
              </form>
            </div>
          )}

          {/* Expandable Accordions */}
          <div className="border-t border-beige divide-y divide-beige pt-2">
            {accordions.map((acc) => {
              const isOpen = openSection === acc.id;
              return (
                <div key={acc.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenSection(isOpen ? "" : acc.id)}
                    className="w-full py-4 flex items-center justify-between text-left text-xs uppercase tracking-[0.16em] font-medium"
                  >
                    <span>{acc.title}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-4 text-sm text-charcoal/80 leading-relaxed">
                      {acc.body}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Authentic Customer Reviews */}
      <section className="mt-16 pt-12 border-t border-beige grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-[11px] uppercase tracking-[0.2em] text-gold-dark">
            Verified Feedback
          </p>
          <h2 className="editorial-heading text-3xl font-medium">
            Customer Reviews ({reviews.length})
          </h2>
          <p className="text-sm text-charcoal/75">
            Only verified purchasers of {product.name} can publish a review.
          </p>

          {user ? (
            <form
              onSubmit={handleReviewSubmit}
              className="p-5 bg-cream border border-beige space-y-3"
            >
              <p className="text-xs uppercase tracking-[0.16em] font-medium">
                Write a Verified Review
              </p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-0.5"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating ? "fill-gold text-gold" : "text-beige"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                required
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your honest experience with fit, comfort and embroidery..."
                className="w-full p-3 bg-ivory border border-beige text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em] hover:bg-maroon transition-colors"
              >
                Submit Review
              </button>
              {reviewStatus && (
                <p className="text-xs text-maroon">{reviewStatus}</p>
              )}
            </form>
          ) : (
            <p className="text-xs text-charcoal/70">
              <Link href="/account" className="text-maroon underline">
                Sign in to your account
              </Link>{" "}
              after purchasing to submit a verified review.
            </p>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="p-8 bg-cream border border-beige text-sm text-charcoal/75">
              No verified reviews have been published for this pair yet.
            </div>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="p-5 bg-cream border border-beige space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < r.rating ? "fill-gold text-gold" : "text-beige"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-maroon font-medium">
                    Verified Buyer
                  </span>
                </div>
                <p className="text-sm text-charcoal/90">{r.review_text}</p>
                <p className="text-xs text-charcoal/60">{r.customer_name}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related & Similar Styles */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-beige space-y-8">
          <h2 className="editorial-heading text-3xl font-medium">
            You May Also Like
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {similarProducts.length > 0 && (
        <section className="mt-14 pt-12 border-t border-beige space-y-8">
          <h2 className="editorial-heading text-3xl font-medium">
            Complete Your Look
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {similarProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {filteredRecent.length > 0 && (
        <section className="mt-14 pt-12 border-t border-beige space-y-8">
          <h2 className="editorial-heading text-3xl font-medium">
            Recently Viewed Products
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredRecent.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Fixed Mobile Add to Cart Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 sm:hidden bg-ivory border-t border-beige px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
        <div>
          <p className="text-xs font-medium truncate max-w-[140px]">{product.name}</p>
          <p className="text-sm font-semibold">
            ₹{product.selling_price_inr.toLocaleString("en-IN")}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddToCart}
          className="px-6 py-2.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em]"
        >
          Add to Bag
        </button>
      </div>
    </div>
  );
}
