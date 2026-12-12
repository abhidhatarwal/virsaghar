"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Ruler, X } from "lucide-react";
import { useStore } from "./StoreProvider";

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    isInWishlist,
    setSizeGuideOpen,
  } = useStore();

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState("");

  useEffect(() => {
    setSelectedSize(null);
    setSizeError("");
  }, [quickViewProduct?.id]);

  if (!quickViewProduct) return null;

  const mainImage =
    quickViewProduct.images.find((i) => i.view_type === "main")?.url ||
    quickViewProduct.images[0]?.url ||
    "/images/demo/prod-maroon-phulkari.jpg";

  const selectedVariant = quickViewProduct.variants.find(
    (v) => v.size === selectedSize
  );

  const handleAdd = () => {
    if (!selectedVariant) {
      setSizeError("Please select an Indian footwear size before adding to bag.");
      return;
    }
    if (selectedVariant.stock_quantity < 1) {
      setSizeError("Selected size is currently out of stock.");
      return;
    }
    addToCart({
      variantId: selectedVariant.id,
      productId: quickViewProduct.id,
      slug: quickViewProduct.slug,
      name: quickViewProduct.name,
      colourName: selectedVariant.colour_name,
      size: selectedVariant.size,
      priceInr: quickViewProduct.selling_price_inr,
      originalPriceInr: quickViewProduct.original_price_inr,
      imageUrl: mainImage,
      quantity: 1,
      maxStock: selectedVariant.stock_quantity,
    });
    setQuickViewProduct(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${quickViewProduct.name}`}
    >
      <div className="bg-ivory border border-beige max-w-3xl w-full grid grid-cols-1 md:grid-cols-2 overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="relative bg-cream aspect-[3/4] md:aspect-auto">
          <img
            src={mainImage}
            alt={quickViewProduct.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5 relative">
          <button
            type="button"
            aria-label="Close quick view"
            onClick={() => setQuickViewProduct(null)}
            className="absolute top-4 right-4 p-2 text-charcoal/70 hover:text-charcoal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="space-y-3 pr-6">
            <p className="text-[11px] uppercase tracking-[0.18em] text-gold-dark">
              {quickViewProduct.category_name || "Punjabi Jutti"}
            </p>
            <h2 className="editorial-heading text-2xl sm:text-3xl font-medium">
              {quickViewProduct.name}
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-lg font-semibold">
                ₹{quickViewProduct.selling_price_inr.toLocaleString("en-IN")}
              </span>
              {quickViewProduct.original_price_inr && (
                <span className="text-sm line-through text-charcoal/50">
                  ₹{quickViewProduct.original_price_inr.toLocaleString("en-IN")}
                </span>
              )}
            </div>
            <p className="text-sm text-charcoal/80 leading-relaxed">
              {quickViewProduct.short_description}
            </p>

            <div className="pt-2">
              <div className="flex items-center justify-between pb-2">
                <span className="text-xs uppercase tracking-[0.14em] font-medium">
                  Select Size (IN)
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs text-maroon underline underline-offset-4"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>Size Guide</span>
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {quickViewProduct.variants.map((v) => {
                  const active = selectedSize === v.size;
                  const oos = v.stock_quantity === 0;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={oos}
                      onClick={() => {
                        setSelectedSize(v.size);
                        setSizeError("");
                      }}
                      className={`py-2 text-xs border transition-colors ${
                        oos
                          ? "border-beige/50 text-charcoal/30 line-through cursor-not-allowed"
                          : active
                            ? "border-charcoal bg-charcoal text-ivory"
                            : "border-beige hover:border-maroon text-charcoal"
                      }`}
                    >
                      {v.size}
                    </button>
                  );
                })}
              </div>
              {sizeError && (
                <p className="text-xs text-maroon mt-2 font-medium">{sizeError}</p>
              )}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 py-3 bg-charcoal text-ivory hover:bg-maroon transition-colors text-xs uppercase tracking-[0.18em] font-medium"
              >
                Add to Bag
              </button>
              <button
                type="button"
                aria-label="Wishlist"
                onClick={() => void toggleWishlist(quickViewProduct.id)}
                className="px-4 border border-beige hover:border-maroon flex items-center justify-center"
              >
                <Heart
                  className={`w-4 h-4 ${
                    isInWishlist(quickViewProduct.id)
                      ? "fill-maroon text-maroon"
                      : "text-charcoal"
                  }`}
                />
              </button>
            </div>
            <Link
              href={`/products/${quickViewProduct.slug}`}
              onClick={() => setQuickViewProduct(null)}
              className="block text-center text-xs uppercase tracking-[0.16em] text-charcoal/80 hover:text-maroon underline underline-offset-4 py-1"
            >
              View Full Product Details →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
