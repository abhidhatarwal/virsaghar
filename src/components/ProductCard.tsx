"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, Heart } from "lucide-react";
import type { ProductWithDetails } from "@/lib/types";
import { useStore } from "./StoreProvider";

export function ProductCard({ product }: { product: ProductWithDetails }) {
  const { isInWishlist, toggleWishlist, setQuickViewProduct, addToCart } = useStore();
  const [quickSizeOpen, setQuickSizeOpen] = useState(false);

  const mainImage =
    product.images.find((i) => i.view_type === "main")?.url ||
    product.images[0]?.url ||
    "/images/demo/prod-maroon-phulkari.jpg";
  const altImage =
    product.images.find((i) => i.view_type === "alternate")?.url ||
    product.images[1]?.url ||
    mainImage;

  const discountPct =
    product.original_price_inr && product.original_price_inr > product.selling_price_inr
      ? Math.round(
          ((product.original_price_inr - product.selling_price_inr) /
            product.original_price_inr) *
            100
        )
      : 0;

  const uniqueColours = Array.from(
    new Map(product.variants.map((v) => [v.colour_name, v.colour_hex])).entries()
  );

  const inWishlist = isInWishlist(product.id);
  const inStockVariants = product.variants.filter((v) => v.stock_quantity > 0);

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] bg-cream border border-gold/40 group-hover:border-gold transition-colors overflow-hidden shadow-xs">
        <Link href={`/products/${product.slug}`} className="block w-full h-full">
          <img
            src={mainImage}
            alt={product.name}
            loading="lazy"
            className={`w-full h-full object-cover transition-opacity duration-500 ${
              altImage !== mainImage ? "group-hover:opacity-0" : "group-hover:scale-[1.03] transition-transform"
            }`}
          />
          {altImage !== mainImage && (
            <img
              src={altImage}
              alt={`${product.name} alternate view`}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-500"
            />
          )}
        </Link>

        {/* Top Left Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {product.is_new_arrival && (
            <span className="bg-ivory/95 text-charcoal border border-beige px-2.5 py-0.5 text-[10px] uppercase tracking-[0.16em] font-medium">
              New
            </span>
          )}
          {product.is_bestseller && (
            <span className="bg-maroon text-ivory px-2.5 py-0.5 text-[10px] uppercase tracking-[0.16em] font-medium">
              Bestseller
            </span>
          )}
          {product.is_demo && (
            <span className="bg-charcoal/80 text-ivory px-2 py-0.5 text-[9px] uppercase tracking-[0.14em]">
              Demo Item
            </span>
          )}
        </div>

        {/* Top Right Actions */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            type="button"
            aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
            onClick={() => void toggleWishlist(product.id)}
            className="w-8 h-8 rounded-full bg-ivory/90 border border-beige flex items-center justify-center text-charcoal hover:text-maroon transition-colors"
          >
            <Heart
              className={`w-4 h-4 ${inWishlist ? "fill-maroon text-maroon" : ""}`}
              strokeWidth={1.6}
            />
          </button>
          <button
            type="button"
            aria-label={`Quick view ${product.name}`}
            onClick={() => setQuickViewProduct(product)}
            className="w-8 h-8 rounded-full bg-ivory/90 border border-beige flex items-center justify-center text-charcoal hover:text-maroon transition-colors"
          >
            <Eye className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Quick Add Size Selector Bar */}
        {inStockVariants.length > 0 && (
          <div className="absolute inset-x-3 bottom-3 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 hidden sm:block">
            {!quickSizeOpen ? (
              <button
                type="button"
                onClick={() => setQuickSizeOpen(true)}
                className="w-full py-2.5 bg-ivory/95 hover:bg-charcoal hover:text-ivory text-charcoal border border-beige text-[11px] uppercase tracking-[0.18em] font-medium transition-colors"
              >
                Quick Add
              </button>
            ) : (
              <div className="bg-ivory/95 border border-beige p-2.5 shadow-lg">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-charcoal/70 pb-1.5">
                  <span>Select Indian Size</span>
                  <button
                    type="button"
                    onClick={() => setQuickSizeOpen(false)}
                    className="underline"
                  >
                    Close
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {product.variants.slice(0, 8).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={v.stock_quantity === 0}
                      onClick={() => {
                        addToCart({
                          variantId: v.id,
                          productId: product.id,
                          slug: product.slug,
                          name: product.name,
                          colourName: v.colour_name,
                          size: v.size,
                          priceInr: product.selling_price_inr,
                          originalPriceInr: product.original_price_inr,
                          imageUrl: mainImage,
                          quantity: 1,
                          maxStock: v.stock_quantity,
                        });
                        setQuickSizeOpen(false);
                      }}
                      className={`py-1 text-xs border transition-colors ${
                        v.stock_quantity === 0
                          ? "border-beige/50 text-charcoal/30 line-through cursor-not-allowed"
                          : "border-beige hover:border-maroon hover:bg-maroon hover:text-ivory"
                      }`}
                    >
                      {v.size}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Product Info */}
      <div className="pt-3.5 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/products/${product.slug}`}
            className="editorial-heading text-lg leading-snug text-charcoal hover:text-maroon transition-colors"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium text-charcoal">
            ₹{product.selling_price_inr.toLocaleString("en-IN")}
          </span>
          {product.original_price_inr &&
            product.original_price_inr > product.selling_price_inr && (
              <>
                <span className="text-charcoal/50 line-through text-xs">
                  ₹{product.original_price_inr.toLocaleString("en-IN")}
                </span>
                <span className="text-maroon text-xs font-medium">
                  ({discountPct}% off)
                </span>
              </>
            )}
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <div className="flex items-center gap-1.5">
            {uniqueColours.map(([name, hex]) => (
              <span
                key={name}
                title={name}
                className="w-3.5 h-3.5 rounded-full border border-beige inline-block"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <span className="text-[11px] text-charcoal/60">
            {product.total_stock > 0 ? "In Stock" : "Out of Stock"}
          </span>
        </div>
      </div>
    </article>
  );
}
