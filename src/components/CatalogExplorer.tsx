"use client";

import React, { useMemo, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { Category, Collection, ProductWithDetails } from "@/lib/types";
import { ProductCard } from "./ProductCard";

interface CatalogExplorerProps {
  title: string;
  subtitle?: string;
  initialProducts: ProductWithDetails[];
  categories: Category[];
  collections: Collection[];
  availableColours: { name: string; hex: string; count: number }[];
  lockedCategorySlug?: string;
  lockedCollectionSlug?: string;
  initialSearchQuery?: string;
}

const SIZES = ["3", "4", "5", "6", "7", "8", "9", "10"];

export function CatalogExplorer({
  title,
  subtitle,
  initialProducts,
  categories,
  collections,
  availableColours,
  lockedCategorySlug,
  lockedCollectionSlug,
  initialSearchQuery = "",
}: CatalogExplorerProps) {
  const [selectedCategory, setSelectedCategory] = useState(lockedCategorySlug || "");
  const [selectedCollection, setSelectedCollection] = useState(lockedCollectionSlug || "");
  const [selectedColour, setSelectedColour] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(6000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<
    "recommended" | "newest" | "price_asc" | "price_desc" | "bestselling" | "rating"
  >("recommended");
  const [visibleCount, setVisibleCount] = useState(12);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = initialSearchQuery.trim().toLowerCase();
    const list = initialProducts.filter((p) => {
      if (selectedCategory && p.category_slug !== selectedCategory) return false;
      if (
        selectedCollection &&
        !p.collections.some((c) => c.slug === selectedCollection)
      ) {
        return false;
      }
      if (
        selectedColour &&
        !p.variants.some(
          (v) => v.colour_name.toLowerCase() === selectedColour.toLowerCase()
        )
      ) {
        return false;
      }
      if (
        selectedSize &&
        !p.variants.some((v) => v.size === selectedSize && v.stock_quantity > 0)
      ) {
        return false;
      }
      if (p.selling_price_inr < minPrice || p.selling_price_inr > maxPrice) {
        return false;
      }
      if (inStockOnly && p.total_stock <= 0) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.short_description} ${p.description} ${
          p.category_name || ""
        } ${p.collections.map((c) => c.name).join(" ")} ${p.variants
          .map((v) => v.colour_name)
          .join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case "newest":
        sorted.sort(
          (a, b) =>
            new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
        );
        break;
      case "price_asc":
        sorted.sort((a, b) => a.selling_price_inr - b.selling_price_inr);
        break;
      case "price_desc":
        sorted.sort((a, b) => b.selling_price_inr - a.selling_price_inr);
        break;
      case "bestselling":
        sorted.sort((a, b) => Number(b.is_bestseller) - Number(a.is_bestseller));
        break;
      case "rating":
        sorted.sort((a, b) => b.avg_rating - a.avg_rating);
        break;
      default:
        sorted.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
    }
    return sorted;
  }, [
    initialProducts,
    initialSearchQuery,
    selectedCategory,
    selectedCollection,
    selectedColour,
    selectedSize,
    minPrice,
    maxPrice,
    inStockOnly,
    sortBy,
  ]);

  const clearFilters = () => {
    if (!lockedCategorySlug) setSelectedCategory("");
    if (!lockedCollectionSlug) setSelectedCollection("");
    setSelectedColour("");
    setSelectedSize("");
    setMinPrice(0);
    setMaxPrice(6000);
    setInStockOnly(false);
  };

  const occasions = collections.filter((c) => c.type === "occasion");
  const curations = collections.filter((c) => c.type !== "occasion");

  const filterBody = (
    <div className="space-y-6 text-sm">
      <div className="flex items-center justify-between pb-2 border-b border-beige">
        <span className="text-xs uppercase tracking-[0.18em] font-semibold">
          Refine By
        </span>
        <button
          type="button"
          onClick={clearFilters}
          className="text-xs text-maroon underline underline-offset-4"
        >
          Reset All
        </button>
      </div>

      {/* Category */}
      {!lockedCategorySlug && (
        <div className="space-y-2.5">
          <p className="text-[11px] uppercase tracking-[0.16em] text-gold-dark font-medium">
            Category
          </p>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory("")}
              className={`block text-left text-xs py-0.5 ${
                selectedCategory === "" ? "text-maroon font-semibold" : "text-charcoal/80"
              }`}
            >
              All Categories
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.slug)}
                className={`block text-left text-xs py-0.5 ${
                  selectedCategory === c.slug
                    ? "text-maroon font-semibold"
                    : "text-charcoal/80 hover:text-maroon"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div className="space-y-2.5">
        <p className="text-[11px] uppercase tracking-[0.16em] text-gold-dark font-medium">
          Price Range (INR)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-charcoal/60 block">Min ₹</label>
            <input
              type="number"
              min={0}
              max={maxPrice}
              step={100}
              value={minPrice}
              onChange={(e) => setMinPrice(Math.max(0, Number(e.target.value)))}
              className="w-full px-2.5 py-1.5 bg-cream border border-beige text-xs"
            />
          </div>
          <div>
            <label className="text-[10px] text-charcoal/60 block">Max ₹</label>
            <input
              type="number"
              min={minPrice}
              max={20000}
              step={100}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Math.max(minPrice, Number(e.target.value)))}
              className="w-full px-2.5 py-1.5 bg-cream border border-beige text-xs"
            />
          </div>
        </div>
      </div>

      {/* Size */}
      <div className="space-y-2.5">
        <p className="text-[11px] uppercase tracking-[0.16em] text-gold-dark font-medium">
          Indian Size
        </p>
        <div className="grid grid-cols-4 gap-1.5">
          {SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setSelectedSize((prev) => (prev === sz ? "" : sz))}
              className={`py-1.5 text-xs border transition-colors ${
                selectedSize === sz
                  ? "bg-charcoal text-ivory border-charcoal"
                  : "border-beige hover:border-maroon"
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Shop by Colour */}
      <div className="space-y-2.5">
        <p className="text-[11px] uppercase tracking-[0.16em] text-gold-dark font-medium">
          Colour
        </p>
        <div className="flex flex-wrap gap-2">
          {availableColours.map((col) => {
            const active = selectedColour.toLowerCase() === col.name.toLowerCase();
            return (
              <button
                key={col.name}
                type="button"
                onClick={() =>
                  setSelectedColour((prev) => (prev === col.name ? "" : col.name))
                }
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs border transition-colors ${
                  active
                    ? "border-maroon bg-cream font-medium"
                    : "border-beige hover:border-charcoal"
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-beige"
                  style={{ backgroundColor: col.hex }}
                />
                <span>{col.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Occasion & Collection */}
      {!lockedCollectionSlug && (
        <>
          <div className="space-y-2.5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-gold-dark font-medium">
              Occasion
            </p>
            <div className="space-y-1.5">
              {occasions.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() =>
                    setSelectedCollection((prev) => (prev === o.slug ? "" : o.slug))
                  }
                  className={`block text-left text-xs py-0.5 ${
                    selectedCollection === o.slug
                      ? "text-maroon font-semibold"
                      : "text-charcoal/80 hover:text-maroon"
                  }`}
                >
                  {o.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] uppercase tracking-[0.16em] text-gold-dark font-medium">
              Collection
            </p>
            <div className="space-y-1.5">
              {curations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    setSelectedCollection((prev) => (prev === c.slug ? "" : c.slug))
                  }
                  className={`block text-left text-xs py-0.5 ${
                    selectedCollection === c.slug
                      ? "text-maroon font-semibold"
                      : "text-charcoal/80 hover:text-maroon"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Availability */}
      <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="accent-maroon"
        />
        <span>In Stock Pairs Only</span>
      </label>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Header */}
      <div className="pb-8 border-b border-beige space-y-2">
        <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark">
          VIRSA GHAR Catalogue
        </p>
        <h1 className="editorial-heading text-4xl sm:text-5xl font-medium">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm sm:text-base text-charcoal/75 max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>

      {/* Controls Bar */}
      <div className="py-5 flex items-center justify-between gap-4 border-b border-beige mb-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 border border-beige bg-cream text-xs uppercase tracking-[0.14em]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>
          <p className="text-xs text-charcoal/70">
            Showing <span className="font-semibold text-charcoal">{filtered.length}</span>{" "}
            {filtered.length === 1 ? "pair" : "pairs"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="catalog-sort"
            className="text-xs uppercase tracking-[0.14em] text-charcoal/70 hidden sm:inline"
          >
            Sort:
          </label>
          <select
            id="catalog-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-2 bg-cream border border-beige text-xs text-charcoal focus:outline-none focus:border-maroon"
          >
            <option value="recommended">Recommended</option>
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="bestselling">Bestselling</option>
            <option value="rating">Customer Rating</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">{filterBody}</aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="bg-cream border border-beige p-12 text-center space-y-4">
              <p className="editorial-heading text-2xl">
                No pairs match your current selection
              </p>
              <p className="text-sm text-charcoal/70">
                Try clearing a colour or size filter to explore more VIRSA GHAR silhouettes.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-6 py-2.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
                {filtered.slice(0, visibleCount).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {visibleCount < filtered.length && (
                <div className="pt-10 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 9)}
                    className="px-8 py-3 border border-charcoal text-xs uppercase tracking-[0.18em] hover:bg-charcoal hover:text-ivory transition-colors"
                  >
                    Load More Juttis
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Bottom Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-charcoal/50"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative bg-ivory border-t border-beige max-h-[82vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-center justify-between">
              <p className="editorial-heading text-2xl">Filter & Refine</p>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFilterOpen(false)}
                className="p-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterBody}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="w-full py-3 bg-charcoal text-ivory text-xs uppercase tracking-[0.18em]"
            >
              Show {filtered.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
