"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, Heart, ShoppingBag } from "lucide-react";
import type { ProductWithDetails } from "@/lib/types";
import { useStore } from "./StoreProvider";

const formatINR = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

export function ProductCard({ product }: { product: ProductWithDetails }) {
  const { isInWishlist, toggleWishlist, setQuickViewProduct, addToCart } =
    useStore();
  const [hovered, setHovered] = useState(false);
  const [showSizes, setShowSizes] = useState(false);

  const mainImg =
    product.images.find((i) => i.view_type === "main") || product.images[0];
  const altImg =
    product.images.find((i) => i.view_type === "alternate") ||
    product.images[1] ||
    mainImg;

  const activeImg = hovered && altImg ? altImg : mainImg;
  const discount =
    product.original_price_inr &&
    product.original_price_inr > product.selling_price_inr
      ? Math.round(
          ((product.original_price_inr - product.selling_price_inr) /
            product.original_price_inr) *
            100
        )
      : 0;
  const wishlisted = isInWishlist(product.id);

  // Unique colours from variants
  const uniqueColours = Array.from(
    new Map(
      product.variants.map((v) => [
        v.colour_name,
        { name: v.colour_name, hex: v.colour_hex },
      ])
    ).values()
  );

  const availableSizes = Array.from(
    new Set(
      product.variants
        .filter((v) => v.is_active && v.stock_quantity > 0)
        .map((v) => v.size)
    )
  ).sort((a, b) => Number(a) - Number(b));

  const handleQuickAdd = (size: string) => {
    const variant = product.variants.find(
      (v) => v.size === size && v.is_active && v.stock_quantity > 0
    );
    if (!variant) return;
    addToCart({
      variantId: variant.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      colourName: variant.colour_name,
      size: variant.size,
      priceInr: product.selling_price_inr,
      originalPriceInr: product.original_price_inr,
      imageUrl: mainImg?.url || "",
      quantity: 1,
      maxStock: variant.stock_quantity,
    });
    setShowSizes(false);
  };

  return (
    <article
      className="group relative flex flex-col transition-transform duration-300 ease-out hover:-translate-y-1.5"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setShowSizes(false);
      }}
    >
      {/* Editorial Frame with Smooth Dual-Image 3D Crossfade */}
      <div className="relative aspect-[4/5] sm:aspect-[3/4] bg-cream border border-charcoal/15 group-hover:border-gold/80 group-hover:shadow-[0_14px_30px_-14px_rgba(38,35,31,0.22)] transition-all duration-400 overflow-hidden">
        <Link href={`/products/${product.slug}`} className="block w-full h-full">
          {mainImg ? (
            <>
              <img
                src={mainImg.url}
                alt={mainImg.alt_text || product.name}
                loading="lazy"
                className={`w-full h-full object-cover object-center transition-all duration-500 ease-out group-hover:scale-[1.04] ${
                  hovered && altImg && altImg.url !== mainImg.url
                    ? "opacity-0"
                    : "opacity-100"
                }`}
              />
              {altImg && altImg.url !== mainImg.url && (
                <img
                  src={altImg.url}
                  alt={altImg.alt_text || product.name}
                  loading="lazy"
                  aria-hidden="true"
                  className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-500 ease-out group-hover:scale-[1.04] ${
                    hovered ? "opacity-100" : "opacity-0"
                  }`}
                />
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-charcoal/40">
              No image
            </div>
          )}
        </Link>

        {/* Minimal Editorial Corner Stamps */}
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1 pointer-events-none">
          {product.is_new_arrival && (
            <span className="bg-ivory/95 border border-charcoal/15 text-charcoal text-[9px] uppercase tracking-[0.2em] px-2 py-0.5 font-medium">
              New Release
            </span>
          )}
          {product.is_bestseller && !product.is_new_arrival && (
            <span className="bg-maroon text-ivory text-[9px] uppercase tracking-[0.2em] px-2 py-0.5 font-medium">
              Signature
            </span>
          )}
        </div>

        {/* Understated Action Controls */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 z-10">
          <button
            type="button"
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            onClick={() => toggleWishlist(product.id)}
            className={`w-8 h-8 flex items-center justify-center border transition-colors ${
              wishlisted
                ? "bg-maroon text-ivory border-maroon"
                : "bg-ivory/90 text-charcoal border-charcoal/15 hover:border-maroon hover:text-maroon"
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${wishlisted ? "fill-current" : ""}`}
            />
          </button>
          <button
            type="button"
            aria-label={`Quick view ${product.name}`}
            onClick={() => setQuickViewProduct(product)}
            className="w-8 h-8 bg-ivory/90 text-charcoal border border-charcoal/15 hover:border-maroon hover:text-maroon flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quick Add Size Strip */}
        {product.total_stock > 0 && availableSizes.length > 0 && (
          <div className="absolute inset-x-0 bottom-0 z-10">
            {!showSizes ? (
              <button
                type="button"
                onClick={() => setShowSizes(true)}
                className="w-full py-2.5 bg-ivory/95 border-t border-charcoal/15 text-charcoal text-[10px] uppercase tracking-[0.22em] font-medium flex items-center justify-center gap-1.5 translate-y-full group-hover:translate-y-0 transition-transform duration-300 hover:bg-maroon hover:text-ivory"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Quick Add</span>
              </button>
            ) : (
              <div className="bg-ivory/95 border-t border-charcoal/20 p-2.5 text-center space-y-1.5">
                <p className="text-[9px] uppercase tracking-[0.2em] text-gold-dark font-medium">
                  Select Indian Size
                </p>
                <div className="flex flex-wrap justify-center gap-1">
                  {availableSizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => handleQuickAdd(size)}
                      className="min-w-[26px] h-7 px-1.5 border border-charcoal/20 text-[11px] hover:bg-maroon hover:text-ivory hover:border-maroon transition-colors"
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Editorial Caption Block */}
      <div className="pt-2.5 sm:pt-3.5 pb-1 flex flex-col flex-1 justify-between space-y-1 border-b border-charcoal/10">
        <div>
          <div className="hidden sm:block text-[10px] uppercase tracking-[0.16em] text-charcoal/55 mb-0.5">
            <span>{product.category_name || "Punjabi Jutti"}</span>
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="block editorial-heading text-base sm:text-lg leading-snug text-charcoal group-hover:text-maroon transition-colors line-clamp-1 font-medium"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-1.5 pb-1.5 sm:pb-2">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-sm font-medium text-charcoal">
              {formatINR(product.selling_price_inr)}
            </span>
            {product.original_price_inr &&
              product.original_price_inr > product.selling_price_inr && (
                <>
                  <span className="text-xs text-charcoal/45 line-through">
                    {formatINR(product.original_price_inr)}
                  </span>
                  {discount > 0 && (
                    <span className="text-[10px] uppercase tracking-wider text-maroon font-medium">
                      -{discount}%
                    </span>
                  )}
                </>
              )}
          </div>

          {/* Colour Dots */}
          {uniqueColours.length > 0 && (
            <div className="flex items-center gap-1" aria-label="Available colours">
              {uniqueColours.slice(0, 4).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="w-2.5 h-2.5 rounded-full border border-charcoal/25"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {product.total_stock === 0 && (
        <span className="text-[10px] uppercase tracking-[0.16em] text-maroon/80 pt-1">
          Currently Sold Out
        </span>
      )}
    </article>
  );
}
