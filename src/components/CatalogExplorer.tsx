"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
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

const PRICE_PRESETS = [
  { label: "All Prices", min: 0, max: 6000 },
  { label: "Under ₹2,800", min: 0, max: 2800 },
  { label: "₹2,800 – ₹3,500", min: 2800, max: 3500 },
  { label: "Above ₹3,500", min: 3500, max: 10000 },
];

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
  const [openGroup, setOpenGroup] = useState<Record<string, boolean>>({
    size: true,
    colour: true,
    occasion: true,
    price: false,
  });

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

  const activeFilterChips: { label: string; clear: () => void }[] = [];
  if (!lockedCategorySlug && selectedCategory) {
    const cName = categories.find((c) => c.slug === selectedCategory)?.name || selectedCategory;
    activeFilterChips.push({ label: cName, clear: () => setSelectedCategory("") });
  }
  if (!lockedCollectionSlug && selectedCollection) {
    const colName =
      collections.find((c) => c.slug === selectedCollection)?.name || selectedCollection;
    activeFilterChips.push({ label: colName, clear: () => setSelectedCollection("") });
  }
  if (selectedColour) {
    activeFilterChips.push({ label: selectedColour, clear: () => setSelectedColour("") });
  }
  if (selectedSize) {
    activeFilterChips.push({ label: `Size ${selectedSize}`, clear: () => setSelectedSize("") });
  }
  if (minPrice > 0 || maxPrice < 6000) {
    activeFilterChips.push({
      label: `₹${minPrice} – ₹${maxPrice}`,
      clear: () => {
        setMinPrice(0);
        setMaxPrice(6000);
      },
    });
  }
  if (inStockOnly) {
    activeFilterChips.push({ label: "In Stock", clear: () => setInStockOnly(false) });
  }

  const toggleGroup = (key: string) =>
    setOpenGroup((prev) => ({ ...prev, [key]: !prev[key] }));

  const filterBody = (
    <div className="space-y-5 text-xs">
      <div className="flex items-center justify-between pb-3 border-b border-charcoal/12">
        <span className="text-[11px] uppercase tracking-[0.2em] font-semibold text-charcoal">
          Filter By
        </span>
        {activeFilterChips.length > 0 && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-[11px] text-maroon hover:underline underline-offset-4"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Size */}
      <div className="border-b border-charcoal/10 pb-4">
        <button
          type="button"
          onClick={() => toggleGroup("size")}
          className="w-full flex items-center justify-between py-1 text-[11px] uppercase tracking-[0.18em] font-medium text-charcoal"
        >
          <span>Indian Size</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${
              openGroup.size ? "rotate-180" : ""
            }`}
          />
        </button>
        {openGroup.size && (
          <div className="grid grid-cols-4 gap-1.5 pt-3">
            {SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setSelectedSize((prev) => (prev === sz ? "" : sz))}
                className={`py-2 rounded-md text-xs font-medium border transition-colors ${
                  selectedSize === sz
                    ? "bg-charcoal text-ivory border-charcoal"
                    : "bg-white border-charcoal/15 hover:border-maroon"
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Colour */}
      <div className="border-b border-charcoal/10 pb-4">
        <button
          type="button"
          onClick={() => toggleGroup("colour")}
          className="w-full flex items-center justify-between py-1 text-[11px] uppercase tracking-[0.18em] font-medium text-charcoal"
        >
          <span>Colour</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${
              openGroup.colour ? "rotate-180" : ""
            }`}
          />
        </button>
        {openGroup.colour && (
          <div className="flex flex-wrap gap-1.5 pt-3">
            {availableColours.map((col) => {
              const active = selectedColour.toLowerCase() === col.name.toLowerCase();
              return (
                <button
                  key={col.name}
                  type="button"
                  onClick={() =>
                    setSelectedColour((prev) => (prev === col.name ? "" : col.name))
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] border transition-colors ${
                    active
                      ? "border-maroon bg-maroon text-ivory font-medium"
                      : "border-charcoal/15 bg-white text-charcoal hover:border-charcoal"
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-charcoal/20"
                    style={{ backgroundColor: col.hex }}
                  />
                  <span>{col.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Occasion & Curation */}
      {!lockedCollectionSlug && (
        <div className="border-b border-charcoal/10 pb-4">
          <button
            type="button"
            onClick={() => toggleGroup("occasion")}
            className="w-full flex items-center justify-between py-1 text-[11px] uppercase tracking-[0.18em] font-medium text-charcoal"
          >
            <span>Occasion &amp; Edit</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                openGroup.occasion ? "rotate-180" : ""
              }`}
            />
          </button>
          {openGroup.occasion && (
            <div className="flex flex-wrap gap-1.5 pt-3">
              {[...occasions, ...curations].map((item) => {
                const active = selectedCollection === item.slug;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setSelectedCollection((prev) =>
                        prev === item.slug ? "" : item.slug
                      )
                    }
                    className={`px-2.5 py-1.5 rounded-full text-[11px] border transition-colors ${
                      active
                        ? "bg-charcoal text-ivory border-charcoal font-medium"
                        : "bg-white border-charcoal/15 text-charcoal/85 hover:border-maroon"
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Price */}
      <div className="border-b border-charcoal/10 pb-4">
        <button
          type="button"
          onClick={() => toggleGroup("price")}
          className="w-full flex items-center justify-between py-1 text-[11px] uppercase tracking-[0.18em] font-medium text-charcoal"
        >
          <span>Price Range</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${
              openGroup.price ? "rotate-180" : ""
            }`}
          />
        </button>
        {openGroup.price && (
          <div className="space-y-3 pt-3">
            <div className="flex flex-wrap gap-1.5">
              {PRICE_PRESETS.map((pr) => {
                const active = minPrice === pr.min && maxPrice === pr.max;
                return (
                  <button
                    key={pr.label}
                    type="button"
                    onClick={() => {
                      setMinPrice(pr.min);
                      setMaxPrice(pr.max);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors ${
                      active
                        ? "bg-charcoal text-ivory border-charcoal"
                        : "bg-white border-charcoal/15 hover:border-maroon"
                    }`}
                  >
                    {pr.label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                max={maxPrice}
                step={100}
                value={minPrice}
                onChange={(e) => setMinPrice(Math.max(0, Number(e.target.value)))}
                placeholder="Min ₹"
                className="w-full px-2.5 py-1.5 rounded-md bg-white border border-charcoal/15 text-xs"
              />
              <input
                type="number"
                min={minPrice}
                max={20000}
                step={100}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Math.max(minPrice, Number(e.target.value)))}
                placeholder="Max ₹"
                className="w-full px-2.5 py-1.5 rounded-md bg-white border border-charcoal/15 text-xs"
              />
            </div>
          </div>
        )}
      </div>

      {/* Availability */}
      <label className="flex items-center justify-between cursor-pointer pt-1">
        <span className="text-[11px] uppercase tracking-[0.14em] text-charcoal/85">
          Ready to Ship Only
        </span>
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="accent-maroon w-4 h-4"
        />
      </label>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Header */}
      <div className="pb-5 space-y-1.5">
        <p className="text-[10px] uppercase tracking-[0.24em] text-gold-dark font-semibold">
          VIRSA GHAR Collection
        </p>
        <h1 className="editorial-heading text-3xl sm:text-5xl font-medium">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-charcoal/75 max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>

      {/* Editorial Underline Tabs: Filter by Jutti Type */}
      {!lockedCategorySlug && categories.length > 0 && (
        <div className="flex items-center gap-5 sm:gap-7 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-charcoal/15 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategory("")}
            className={`shrink-0 py-3 text-xs uppercase tracking-[0.16em] border-b-2 transition-colors ${
              selectedCategory === ""
                ? "border-maroon text-maroon font-semibold"
                : "border-transparent text-charcoal/65 hover:text-charcoal"
            }`}
          >
            All Juttis
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() =>
                setSelectedCategory((prev) => (prev === c.slug ? "" : c.slug))
              }
              className={`shrink-0 py-3 text-xs uppercase tracking-[0.16em] border-b-2 transition-colors ${
                selectedCategory === c.slug
                  ? "border-maroon text-maroon font-semibold"
                  : "border-transparent text-charcoal/65 hover:text-charcoal"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Segmented Shop by Occasion Filter Bar */}
      {!lockedCollectionSlug && occasions.length > 0 && (
        <div className="pt-4 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
          <span className="text-[10px] uppercase tracking-[0.22em] text-gold-dark font-semibold shrink-0">
            Shop by Occasion
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto bg-parchment/60 border border-charcoal/12 rounded-xl p-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCollection("")}
              className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs transition-all ${
                selectedCollection === ""
                  ? "bg-ivory text-charcoal font-medium shadow-xs border border-charcoal/12"
                  : "text-charcoal/70 hover:text-charcoal"
              }`}
            >
              All Occasions
            </button>
            {occasions.map((occ) => {
              const active = selectedCollection === occ.slug;
              return (
                <button
                  key={occ.id}
                  type="button"
                  onClick={() =>
                    setSelectedCollection((prev) =>
                      prev === occ.slug ? "" : occ.slug
                    )
                  }
                  className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs transition-all ${
                    active
                      ? "bg-maroon text-ivory font-medium shadow-xs"
                      : "text-charcoal/75 hover:text-maroon hover:bg-ivory/60"
                  }`}
                >
                  {occ.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Controls + Active Filter Chips */}
      <div className="py-4 flex flex-wrap items-center justify-between gap-3 mb-5 border-b border-charcoal/12">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-charcoal/20 bg-white text-xs font-medium"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterChips.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-maroon text-ivory text-[10px]">
                {activeFilterChips.length}
              </span>
            )}
          </button>

          <p className="text-xs text-charcoal/65">
            <span className="font-semibold text-charcoal">{filtered.length}</span>{" "}
            {filtered.length === 1 ? "pair" : "pairs"}
          </p>

          {activeFilterChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.clear}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-parchment border border-charcoal/15 text-[11px] text-charcoal hover:border-maroon"
            >
              <span>{chip.label}</span>
              <X className="w-3 h-3 text-charcoal/60" />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="catalog-sort"
            className="text-[11px] uppercase tracking-[0.14em] text-charcoal/60 hidden sm:inline"
          >
            Sort
          </label>
          <select
            id="catalog-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-3 py-1.5 rounded-lg bg-white border border-charcoal/15 text-xs text-charcoal focus:outline-none focus:border-maroon"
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Minimal Desktop Filter Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-parchment/45 border border-charcoal/12 p-5 sticky top-24">
            {filterBody}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            initialProducts.length === 0 ? (
              <div className="bg-parchment/45 border border-charcoal/15 p-10 sm:p-14 text-center space-y-4">
                <p className="text-[11px] uppercase tracking-[0.22em] text-gold-dark font-semibold">
                  VIRSA GHAR
                </p>
                <p className="editorial-heading text-2xl sm:text-3xl text-charcoal">
                  Collection Launching Soon
                </p>
                <p className="text-xs sm:text-sm text-charcoal/75 max-w-md mx-auto leading-relaxed">
                  Our inaugural Punjabi jutti pieces are currently being prepared for launch. Explore our heritage story or contact our care desk for bespoke sizing enquiries.
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <a
                    href="/our-story"
                    className="px-6 py-2.5 bg-maroon text-ivory text-xs uppercase tracking-[0.16em] hover:bg-maroon-dark transition-colors"
                  >
                    Explore Our Story
                  </a>
                  <a
                    href="/contact"
                    className="px-6 py-2.5 border border-charcoal text-charcoal text-xs uppercase tracking-[0.16em] hover:bg-charcoal hover:text-ivory transition-colors"
                  >
                    Contact Us
                  </a>
                </div>
              </div>
            ) : (
              <div className="bg-parchment/45 border border-charcoal/15 p-10 text-center space-y-3">
                <p className="editorial-heading text-2xl">
                  No pairs match your current selection
                </p>
                <p className="text-xs sm:text-sm text-charcoal/70">
                  Try clearing a colour or size filter to explore more VIRSA GHAR styles.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-6 py-2.5 bg-charcoal text-ivory text-xs uppercase tracking-[0.16em]"
                >
                  Reset Filters
                </button>
              </div>
            )
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-6">
                {filtered.slice(0, visibleCount).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {visibleCount < filtered.length && (
                <div className="pt-8 text-center">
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

      {/* Mobile Bottom Filter Sheet */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-charcoal/50 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative bg-ivory border-t border-charcoal/15 rounded-t-2xl max-h-[82vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between">
              <p className="editorial-heading text-2xl">Filter &amp; Refine</p>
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
              className="w-full py-3 rounded-lg bg-charcoal text-ivory text-xs uppercase tracking-[0.18em] font-medium"
            >
              Show {filtered.length} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
