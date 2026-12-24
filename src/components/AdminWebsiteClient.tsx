"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Globe,
  LogOut,
  Plus,
  Save,
  Settings,
  Trash2,
} from "lucide-react";
import type { Category, Collection, SiteSettings } from "@/lib/types";
import { userHasCapability } from "@/lib/departments";
import type { AuthUser } from "./StoreProvider";

type SectionTab =
  | "header"
  | "hero"
  | "categories"
  | "collections"
  | "heritage"
  | "occasions"
  | "banner_pillars"
  | "social_reviews"
  | "footer_pages";

const SECTION_TABS: { id: SectionTab; label: string }[] = [
  { id: "header", label: "Header & Announcements" },
  { id: "hero", label: "Hero Section" },
  { id: "categories", label: "Categories Section" },
  { id: "collections", label: "Loved & New Arrivals" },
  { id: "heritage", label: "Heritage Monograph" },
  { id: "occasions", label: "Occasions Section" },
  { id: "banner_pillars", label: "Banner & Why VIRSA" },
  { id: "social_reviews", label: "Instagram, Reviews & Dispatch" },
  { id: "footer_pages", label: "Footer, FAQs & Pages" },
];

export function AdminWebsiteClient({
  initialUser,
  embedded = false,
}: {
  initialUser: AuthUser | null;
  embedded?: boolean;
}) {
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [section, setSection] = useState<SectionTab>("header");
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, tRes] = await Promise.all([
        fetch("/api/admin/settings"),
        fetch("/api/admin/taxonomy"),
      ]);
      if (sRes.ok) {
        const sd = (await sRes.json()) as { settings: SiteSettings };
        setSettings(sd.settings);
      }
      if (tRes.ok) {
        const td = (await tRes.json()) as {
          categories: Category[];
          collections: Collection[];
        };
        setCategories(td.categories || []);
        setCollections(td.collections || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const canEditSite = userHasCapability(user, "website");

  useEffect(() => {
    if (canEditSite) {
      void loadData();
    } else {
      setLoading(false);
    }
  }, [canEditSite, loadData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const d = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok || !d.user) {
        setLoginError(d.error || "Invalid credentials.");
      } else if (!userHasCapability(d.user, "website")) {
        setLoginError("Co-Founder or Brand & Marketing access required.");
      } else {
        setUser(d.user);
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setBanner("");
    try {
      const [sRes, tRes] = await Promise.all([
        fetch("/api/admin/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(settings),
        }),
        fetch("/api/admin/taxonomy", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ categories, collections }),
        }),
      ]);
      if (sRes.ok && tRes.ok) {
        setBanner("All website text and media changes have been published live.");
      } else {
        setBanner("Some updates failed to save. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (!user || !canEditSite) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-neutral-200/80 rounded-2xl shadow-sm p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-1">
            <p className="text-[10px] uppercase tracking-[0.24em] text-neutral-500">
              VIRSA GHAR · Console
            </p>
            <h1 className="editorial-heading text-3xl font-medium text-charcoal">
              Website Editor Sign In
            </h1>
          </div>

          {loginError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-maroon">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 block pb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-neutral-200 text-sm focus:bg-white focus:border-maroon focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-[0.14em] text-neutral-500 block pb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF8F4] border border-neutral-200 text-sm focus:bg-white focus:border-maroon focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-lg bg-charcoal text-ivory hover:bg-maroon text-xs uppercase tracking-[0.18em] font-medium transition-colors disabled:opacity-60"
            >
              {loggingIn ? "Signing In..." : "Open Website Editor"}
            </button>
          </form>

          <div className="text-center text-xs text-neutral-500 pt-3 border-t border-neutral-100">
            <Link href="/admin" className="hover:text-maroon transition-colors">
              ← Return to Admin Console
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? "space-y-5 text-charcoal" : "min-h-screen bg-[#FAF8F4] text-charcoal"}>
      {!embedded ? (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-charcoal transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Admin
              </Link>
              <span className="text-neutral-300">/</span>
              <div>
                <p className="editorial-heading text-lg font-semibold tracking-[0.06em] flex items-center gap-2 leading-none">
                  <Globe className="w-4 h-4 text-maroon" />
                  <span>Website Editor</span>
                </p>
                <p className="text-[11px] text-neutral-500 mt-0.5">{user.email}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <Link
                href="/admin?tab=settings"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 bg-white hover:border-charcoal transition-colors"
              >
                <Settings className="w-3.5 h-3.5" /> Store Settings
              </Link>
              <Link
                href="/"
                className="px-3.5 py-2 rounded-lg border border-neutral-200 bg-white hover:border-charcoal transition-colors"
              >
                Live Website ↗
              </Link>
              <button
                type="button"
                disabled={saving || !settings}
                onClick={() => handleSave()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-maroon text-ivory font-medium hover:bg-maroon-dark transition-colors disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? "Publishing..." : "Publish Changes"}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" });
                  setUser(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 text-neutral-600 hover:text-maroon transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </header>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-neutral-200/80 rounded-2xl px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-maroon" />
            <span className="text-xs font-semibold text-charcoal">
              Live Storefront Sections Editor
            </span>
          </div>
          <button
            type="button"
            disabled={saving || !settings}
            onClick={() => handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-maroon text-ivory text-xs font-medium hover:bg-maroon-dark transition-colors disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Publishing..." : "Publish Website Changes"}</span>
          </button>
        </div>
      )}

      <div className={embedded ? "space-y-5" : "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6"}>
        {banner && (
          <div className="px-4 py-3 rounded-xl bg-white border border-maroon/30 text-xs text-maroon flex items-center justify-between shadow-xs">
            <span>{banner}</span>
            <button type="button" onClick={() => setBanner("")} className="underline">
              Dismiss
            </button>
          </div>
        )}

        {loading || !settings ? (
          <div className="p-10 rounded-2xl bg-white border border-neutral-200/80 text-sm text-neutral-500 text-center">
            Loading website sections...
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className={embedded ? "space-y-5" : "grid lg:grid-cols-12 gap-8 items-start"}
          >
            <aside className={embedded ? "" : "lg:col-span-3 lg:sticky lg:top-24"}>
              <div
                className={
                  embedded
                    ? "flex flex-wrap gap-1.5 bg-white border border-neutral-200/80 rounded-2xl p-2"
                    : "bg-white border border-neutral-200/80 rounded-2xl p-2 space-y-1 shadow-[0_1px_2px_rgba(24,24,27,0.03)]"
                }
              >
                {SECTION_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSection(t.id)}
                    className={
                      embedded
                        ? `px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
                            section === t.id
                              ? "bg-charcoal text-ivory shadow-xs"
                              : "text-neutral-600 hover:bg-neutral-100 hover:text-charcoal"
                          }`
                        : `w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                            section === t.id
                              ? "bg-charcoal text-ivory shadow-xs"
                              : "text-neutral-600 hover:bg-neutral-100/80 hover:text-charcoal"
                          }`
                    }
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </aside>

            <div className={embedded ? "space-y-6" : "lg:col-span-9 space-y-6"}>
              {/* 1. HEADER & ANNOUNCEMENTS */}
              {section === "header" && (
                <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-5 text-xs">
                  <h2 className="editorial-heading text-2xl">
                    Announcement Bar &amp; Navigation Text
                  </h2>
                  <label className="block">
                    <span className="block pb-1 font-medium">
                      Top Announcement Messages (one line per rotating message)
                    </span>
                    <textarea
                      rows={3}
                      value={settings.announcements.join("\n")}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          announcements: e.target.value.split("\n"),
                        })
                      }
                      className="w-full px-3 py-2 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl"
                    />
                  </label>

                  <div className="grid sm:grid-cols-3 gap-3">
                    <Field
                      label="Shop Nav Label"
                      value={settings.nav.shop_label}
                      onChange={(v) =>
                        setSettings({ ...settings, nav: { ...settings.nav, shop_label: v } })
                      }
                    />
                    <Field
                      label="Collections Nav Label"
                      value={settings.nav.collections_label}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          nav: { ...settings.nav, collections_label: v },
                        })
                      }
                    />
                    <Field
                      label="Our Story Nav Label"
                      value={settings.nav.story_label}
                      onChange={(v) =>
                        setSettings({ ...settings, nav: { ...settings.nav, story_label: v } })
                      }
                    />
                    <Field
                      label="Track Order Nav Label"
                      value={settings.nav.track_label}
                      onChange={(v) =>
                        setSettings({ ...settings, nav: { ...settings.nav, track_label: v } })
                      }
                    />
                    <Field
                      label="Size Guide Nav Label"
                      value={settings.nav.size_guide_label}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          nav: { ...settings.nav, size_guide_label: v },
                        })
                      }
                    />
                    <Field
                      label="Contact Nav Label"
                      value={settings.nav.contact_label}
                      onChange={(v) =>
                        setSettings({ ...settings, nav: { ...settings.nav, contact_label: v } })
                      }
                    />
                  </div>

                  <Field
                    label="Shop Dropdown Heading"
                    value={settings.nav.shop_dropdown_title}
                    onChange={(v) =>
                      setSettings({
                        ...settings,
                        nav: { ...settings.nav, shop_dropdown_title: v },
                      })
                    }
                  />

                  <div className="space-y-2 pt-2 border-t border-neutral-100">
                    <div className="flex items-center justify-between">
                      <span className="font-medium uppercase tracking-wider">
                        Shop Dropdown Menu Links
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            shop_dropdown_links: [
                              ...settings.shop_dropdown_links,
                              { label: "New Link", href: "/shop" },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl hover:border-maroon"
                      >
                        <Plus className="w-3 h-3" /> Add Link
                      </button>
                    </div>
                    {settings.shop_dropdown_links.map((link, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          value={link.label}
                          onChange={(e) => {
                            const next = [...settings.shop_dropdown_links];
                            next[idx] = { ...link, label: e.target.value };
                            setSettings({ ...settings, shop_dropdown_links: next });
                          }}
                          placeholder="Label"
                          className="col-span-5 px-2.5 py-1.5 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl"
                        />
                        <input
                          value={link.href}
                          onChange={(e) => {
                            const next = [...settings.shop_dropdown_links];
                            next[idx] = { ...link, href: e.target.value };
                            setSettings({ ...settings, shop_dropdown_links: next });
                          }}
                          placeholder="/collections/..."
                          className="col-span-6 px-2.5 py-1.5 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              shop_dropdown_links: settings.shop_dropdown_links.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="col-span-1 p-1.5 text-maroon hover:bg-ivory"
                          aria-label="Remove dropdown link"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. HERO SECTION */}
              {section === "hero" && (
                <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4 text-xs">
                  <h2 className="editorial-heading text-2xl">Homepage Hero Section</h2>
                  <Field
                    label="Hero Background Image URL"
                    value={settings.hero.image_url}
                    onChange={(v) =>
                      setSettings({ ...settings, hero: { ...settings.hero, image_url: v } })
                    }
                  />
                  <Field
                    label="Hero Main Headline"
                    value={settings.hero.heading}
                    onChange={(v) =>
                      setSettings({ ...settings, hero: { ...settings.hero, heading: v } })
                    }
                  />
                  <Field
                    label="Hero Italic Subtitle"
                    value={settings.hero.subtitle}
                    onChange={(v) =>
                      setSettings({ ...settings, hero: { ...settings.hero, subtitle: v } })
                    }
                  />
                  <TextAreaField
                    label="Hero Description"
                    rows={2}
                    value={settings.hero.description}
                    onChange={(v) =>
                      setSettings({ ...settings, hero: { ...settings.hero, description: v } })
                    }
                  />
                  <div className="grid sm:grid-cols-2 gap-3">
                    <Field
                      label="Primary Button Text"
                      value={settings.hero.primary_cta_label}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          hero: { ...settings.hero, primary_cta_label: v },
                        })
                      }
                    />
                    <Field
                      label="Primary Button Link"
                      value={settings.hero.primary_cta_href}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          hero: { ...settings.hero, primary_cta_href: v },
                        })
                      }
                    />
                    <Field
                      label="Secondary Link Text"
                      value={settings.hero.secondary_cta_label}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          hero: { ...settings.hero, secondary_cta_label: v },
                        })
                      }
                    />
                    <Field
                      label="Secondary Link URL"
                      value={settings.hero.secondary_cta_href}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          hero: { ...settings.hero, secondary_cta_href: v },
                        })
                      }
                    />
                    <Field
                      label="Photo Frame Caption"
                      value={settings.hero.folio_caption}
                      onChange={(v) =>
                        setSettings({ ...settings, hero: { ...settings.hero, folio_caption: v } })
                      }
                    />
                    <Field
                      label="Photo Frame Punjabi Label"
                      value={settings.hero.folio_punjabi}
                      onChange={(v) =>
                        setSettings({ ...settings, hero: { ...settings.hero, folio_punjabi: v } })
                      }
                    />
                  </div>

                  <div className="pt-2 border-t border-neutral-100 space-y-2">
                    <p className="font-medium uppercase tracking-wider">
                      3 Hero Key Highlights (Bottom Bar)
                    </p>
                    <div className="grid sm:grid-cols-3 gap-3">
                      {settings.hero.highlights.map((hl, idx) => (
                        <div key={idx} className="p-3 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2">
                          <input
                            value={hl.title}
                            onChange={(e) => {
                              const next = [...settings.hero.highlights];
                              next[idx] = { ...hl, title: e.target.value };
                              setSettings({
                                ...settings,
                                hero: { ...settings.hero, highlights: next },
                              });
                            }}
                            placeholder="Title"
                            className="w-full px-2 py-1 border border-beige"
                          />
                          <input
                            value={hl.subtitle}
                            onChange={(e) => {
                              const next = [...settings.hero.highlights];
                              next[idx] = { ...hl, subtitle: e.target.value };
                              setSettings({
                                ...settings,
                                hero: { ...settings.hero, highlights: next },
                              });
                            }}
                            placeholder="Subtitle"
                            className="w-full px-2 py-1 border border-beige"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 3. CATEGORIES SECTION */}
              {section === "categories" && (
                <div className="space-y-6 text-xs">
                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">
                      Shop by Category — Section Copy
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <Field
                        label="Eyebrow"
                        value={settings.homepage_sections.categories.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              categories: {
                                ...settings.homepage_sections.categories,
                                eyebrow: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Section Heading"
                        value={settings.homepage_sections.categories.heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              categories: {
                                ...settings.homepage_sections.categories,
                                heading: v,
                              },
                            },
                          })
                        }
                      />
                    </div>
                    <TextAreaField
                      label="Section Description"
                      rows={2}
                      value={settings.homepage_sections.categories.description}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          homepage_sections: {
                            ...settings.homepage_sections,
                            categories: {
                              ...settings.homepage_sections.categories,
                              description: v,
                            },
                          },
                        })
                      }
                    />
                    <div className="grid sm:grid-cols-3 gap-3">
                      <Field
                        label="Featured Card Tag"
                        value={settings.homepage_sections.categories.featured_badge}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              categories: {
                                ...settings.homepage_sections.categories,
                                featured_badge: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Card CTA Label"
                        value={settings.homepage_sections.categories.cta_label}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              categories: {
                                ...settings.homepage_sections.categories,
                                cta_label: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="6th Strip Eyebrow"
                        value={settings.homepage_sections.categories.trailing_eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              categories: {
                                ...settings.homepage_sections.categories,
                                trailing_eyebrow: v,
                              },
                            },
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">
                      Individual Category Cards ({categories.length})
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-4">
                      {categories.map((cat, idx) => (
                        <div key={cat.id} className="p-4 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2.5">
                          <p className="text-[10px] uppercase tracking-wider text-gold-dark">
                            /{cat.slug}
                          </p>
                          <Field
                            label="Category Name"
                            value={cat.name}
                            onChange={(v) => {
                              const next = [...categories];
                              next[idx] = { ...cat, name: v };
                              setCategories(next);
                            }}
                          />
                          <TextAreaField
                            label="Short Description"
                            rows={2}
                            value={cat.description}
                            onChange={(v) => {
                              const next = [...categories];
                              next[idx] = { ...cat, description: v };
                              setCategories(next);
                            }}
                          />
                          <Field
                            label="Image URL"
                            value={cat.image_url}
                            onChange={(v) => {
                              const next = [...categories];
                              next[idx] = { ...cat, image_url: v };
                              setCategories(next);
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 4. BESTSELLERS & NEW ARRIVALS */}
              {section === "collections" && (
                <div className="space-y-6 text-xs">
                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">
                      The Loved Collection (Bestsellers Section)
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <Field
                        label="Eyebrow"
                        value={settings.homepage_sections.bestsellers.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              bestsellers: {
                                ...settings.homepage_sections.bestsellers,
                                eyebrow: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Heading"
                        value={settings.homepage_sections.bestsellers.heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              bestsellers: {
                                ...settings.homepage_sections.bestsellers,
                                heading: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Subtitle"
                        value={settings.homepage_sections.bestsellers.subtitle}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              bestsellers: {
                                ...settings.homepage_sections.bestsellers,
                                subtitle: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="View All Link Label"
                        value={settings.homepage_sections.bestsellers.cta_label}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              bestsellers: {
                                ...settings.homepage_sections.bestsellers,
                                cta_label: v,
                              },
                            },
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">
                      Fresh from Our Collection (New Arrivals Section)
                    </h2>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <Field
                        label="Eyebrow"
                        value={settings.homepage_sections.new_arrivals.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              new_arrivals: {
                                ...settings.homepage_sections.new_arrivals,
                                eyebrow: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Heading"
                        value={settings.homepage_sections.new_arrivals.heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              new_arrivals: {
                                ...settings.homepage_sections.new_arrivals,
                                heading: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="View All Link Label"
                        value={settings.homepage_sections.new_arrivals.cta_label}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              new_arrivals: {
                                ...settings.homepage_sections.new_arrivals,
                                cta_label: v,
                              },
                            },
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 5. HERITAGE SECTION */}
              {section === "heritage" && (
                <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4 text-xs">
                  <h2 className="editorial-heading text-2xl">
                    Heritage Storytelling Section (Homepage &amp; Our Story)
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <Field
                      label="Eyebrow"
                      value={settings.heritage.eyebrow}
                      onChange={(v) =>
                        setSettings({ ...settings, heritage: { ...settings.heritage, eyebrow: v } })
                      }
                    />
                    <Field
                      label="Image URL"
                      value={settings.heritage.image_url}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          heritage: { ...settings.heritage, image_url: v },
                        })
                      }
                    />
                    <Field
                      label="Photo Caption (Left)"
                      value={settings.heritage.caption_left}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          heritage: { ...settings.heritage, caption_left: v },
                        })
                      }
                    />
                    <Field
                      label="Photo Caption (Punjabi)"
                      value={settings.heritage.caption_punjabi}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          heritage: { ...settings.heritage, caption_punjabi: v },
                        })
                      }
                    />
                  </div>
                  <Field
                    label="Heritage Heading"
                    value={settings.heritage.heading}
                    onChange={(v) =>
                      setSettings({ ...settings, heritage: { ...settings.heritage, heading: v } })
                    }
                  />
                  <Field
                    label="Pull Quote / Lead Line"
                    value={settings.heritage.lead}
                    onChange={(v) =>
                      setSettings({ ...settings, heritage: { ...settings.heritage, lead: v } })
                    }
                  />
                  <TextAreaField
                    label="Story Paragraphs (separate paragraphs with a blank line)"
                    rows={5}
                    value={settings.heritage.body_paragraphs.join("\n\n")}
                    onChange={(v) =>
                      setSettings({
                        ...settings,
                        heritage: {
                          ...settings.heritage,
                          body_paragraphs: v.split(/\n\s*\n/).filter(Boolean),
                        },
                      })
                    }
                  />
                  <div className="grid sm:grid-cols-3 gap-3">
                    <Field
                      label="Closing Signature Line"
                      value={settings.heritage.closing_line}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          heritage: { ...settings.heritage, closing_line: v },
                        })
                      }
                    />
                    <Field
                      label="Button Label"
                      value={settings.heritage.cta_label}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          heritage: { ...settings.heritage, cta_label: v },
                        })
                      }
                    />
                    <Field
                      label="Button Link"
                      value={settings.heritage.cta_href}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          heritage: { ...settings.heritage, cta_href: v },
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {/* 6. OCCASIONS SECTION */}
              {section === "occasions" && (
                <div className="space-y-6 text-xs">
                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">
                      Shop by Occasion — Section Copy
                    </h2>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <Field
                        label="Eyebrow"
                        value={settings.homepage_sections.occasions.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              occasions: {
                                ...settings.homepage_sections.occasions,
                                eyebrow: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Section Heading"
                        value={settings.homepage_sections.occasions.heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              occasions: {
                                ...settings.homepage_sections.occasions,
                                heading: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Card CTA Label"
                        value={settings.homepage_sections.occasions.cta_label}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              occasions: {
                                ...settings.homepage_sections.occasions,
                                cta_label: v,
                              },
                            },
                          })
                        }
                      />
                    </div>
                    <TextAreaField
                      label="Section Description"
                      rows={2}
                      value={settings.homepage_sections.occasions.description}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          homepage_sections: {
                            ...settings.homepage_sections,
                            occasions: {
                              ...settings.homepage_sections.occasions,
                              description: v,
                            },
                          },
                        })
                      }
                    />
                  </div>

                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">
                      Occasions &amp; Curated Collections ({collections.length})
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-4">
                      {collections.map((col, idx) => (
                        <div key={col.id} className="p-4 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2.5">
                          <p className="text-[10px] uppercase tracking-wider text-gold-dark">
                            {col.type} · /{col.slug}
                          </p>
                          <Field
                            label="Name"
                            value={col.name}
                            onChange={(v) => {
                              const next = [...collections];
                              next[idx] = { ...col, name: v };
                              setCollections(next);
                            }}
                          />
                          <Field
                            label="Subtitle"
                            value={col.subtitle}
                            onChange={(v) => {
                              const next = [...collections];
                              next[idx] = { ...col, subtitle: v };
                              setCollections(next);
                            }}
                          />
                          <TextAreaField
                            label="Description"
                            rows={2}
                            value={col.description}
                            onChange={(v) => {
                              const next = [...collections];
                              next[idx] = { ...col, description: v };
                              setCollections(next);
                            }}
                          />
                          <Field
                            label="Image URL"
                            value={col.image_url}
                            onChange={(v) => {
                              const next = [...collections];
                              next[idx] = { ...col, image_url: v };
                              setCollections(next);
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 7. CULTURAL BANNER & WHY VIRSA GHAR */}
              {section === "banner_pillars" && (
                <div className="space-y-6 text-xs">
                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">
                      Punjabi Cultural Editorial Banner
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <Field
                        label="Eyebrow"
                        value={settings.cultural_banner.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            cultural_banner: { ...settings.cultural_banner, eyebrow: v },
                          })
                        }
                      />
                      <Field
                        label="Banner Image URL"
                        value={settings.cultural_banner.image_url}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            cultural_banner: { ...settings.cultural_banner, image_url: v },
                          })
                        }
                      />
                    </div>
                    <Field
                      label="Banner Heading"
                      value={settings.cultural_banner.heading}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          cultural_banner: { ...settings.cultural_banner, heading: v },
                        })
                      }
                    />
                    <div className="grid sm:grid-cols-3 gap-3">
                      <Field
                        label="Subtitle"
                        value={settings.cultural_banner.subtitle}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            cultural_banner: { ...settings.cultural_banner, subtitle: v },
                          })
                        }
                      />
                      <Field
                        label="Button Text"
                        value={settings.cultural_banner.cta_label}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            cultural_banner: { ...settings.cultural_banner, cta_label: v },
                          })
                        }
                      />
                      <Field
                        label="Button Link"
                        value={settings.cultural_banner.cta_href}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            cultural_banner: { ...settings.cultural_banner, cta_href: v },
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">
                      Why VIRSA GHAR? — Brand Ledger
                    </h2>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <Field
                        label="Eyebrow"
                        value={settings.homepage_sections.why_virsa.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              why_virsa: {
                                ...settings.homepage_sections.why_virsa,
                                eyebrow: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Heading"
                        value={settings.homepage_sections.why_virsa.heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              why_virsa: {
                                ...settings.homepage_sections.why_virsa,
                                heading: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Punjabi Subtitle"
                        value={settings.homepage_sections.why_virsa.punjabi_subtitle}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              why_virsa: {
                                ...settings.homepage_sections.why_virsa,
                                punjabi_subtitle: v,
                              },
                            },
                          })
                        }
                      />
                    </div>
                    <TextAreaField
                      label="Ledger Intro Description"
                      rows={2}
                      value={settings.homepage_sections.why_virsa.description}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          homepage_sections: {
                            ...settings.homepage_sections,
                            why_virsa: {
                              ...settings.homepage_sections.why_virsa,
                              description: v,
                            },
                          },
                        })
                      }
                    />
                    <div className="grid sm:grid-cols-2 gap-4 pt-2">
                      {settings.homepage_sections.why_virsa.pillars.map((pil, idx) => (
                        <div key={idx} className="p-4 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2">
                          <div className="grid grid-cols-3 gap-2">
                            <Field
                              label="Index"
                              value={pil.index}
                              onChange={(v) => {
                                const next = [...settings.homepage_sections.why_virsa.pillars];
                                next[idx] = { ...pil, index: v };
                                setSettings({
                                  ...settings,
                                  homepage_sections: {
                                    ...settings.homepage_sections,
                                    why_virsa: {
                                      ...settings.homepage_sections.why_virsa,
                                      pillars: next,
                                    },
                                  },
                                });
                              }}
                            />
                            <div className="col-span-2">
                              <Field
                                label="Punjabi Label"
                                value={pil.punjabi}
                                onChange={(v) => {
                                  const next = [...settings.homepage_sections.why_virsa.pillars];
                                  next[idx] = { ...pil, punjabi: v };
                                  setSettings({
                                    ...settings,
                                    homepage_sections: {
                                      ...settings.homepage_sections,
                                      why_virsa: {
                                        ...settings.homepage_sections.why_virsa,
                                        pillars: next,
                                      },
                                    },
                                  });
                                }}
                              />
                            </div>
                          </div>
                          <Field
                            label="Title"
                            value={pil.title}
                            onChange={(v) => {
                              const next = [...settings.homepage_sections.why_virsa.pillars];
                              next[idx] = { ...pil, title: v };
                              setSettings({
                                ...settings,
                                homepage_sections: {
                                  ...settings.homepage_sections,
                                  why_virsa: {
                                    ...settings.homepage_sections.why_virsa,
                                    pillars: next,
                                  },
                                },
                              });
                            }}
                          />
                          <TextAreaField
                            label="Description"
                            rows={2}
                            value={pil.text}
                            onChange={(v) => {
                              const next = [...settings.homepage_sections.why_virsa.pillars];
                              next[idx] = { ...pil, text: v };
                              setSettings({
                                ...settings,
                                homepage_sections: {
                                  ...settings.homepage_sections,
                                  why_virsa: {
                                    ...settings.homepage_sections.why_virsa,
                                    pillars: next,
                                  },
                                },
                              });
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 8. INSTAGRAM, REVIEWS & NEWSLETTER */}
              {section === "social_reviews" && (
                <div className="space-y-6 text-xs">
                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">
                      Instagram Visual Journal &amp; Posts
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <Field
                        label="Eyebrow"
                        value={settings.homepage_sections.instagram.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              instagram: { ...settings.homepage_sections.instagram, eyebrow: v },
                            },
                          })
                        }
                      />
                      <Field
                        label="Heading"
                        value={settings.homepage_sections.instagram.heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              instagram: { ...settings.homepage_sections.instagram, heading: v },
                            },
                          })
                        }
                      />
                      <Field
                        label="Subtitle"
                        value={settings.homepage_sections.instagram.subtitle}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              instagram: { ...settings.homepage_sections.instagram, subtitle: v },
                            },
                          })
                        }
                      />
                      <Field
                        label="Follow Button Label"
                        value={settings.homepage_sections.instagram.cta_label}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              instagram: { ...settings.homepage_sections.instagram, cta_label: v },
                            },
                          })
                        }
                      />
                    </div>

                    <div className="space-y-3 pt-2 border-t border-neutral-100">
                      <div className="flex items-center justify-between">
                        <span className="font-medium uppercase tracking-wider">
                          Instagram Grid Tiles ({settings.instagram_posts.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              instagram_posts: [
                                ...settings.instagram_posts,
                                {
                                  id: `ig-${Date.now()}`,
                                  image_url: "/images/demo/hero-editorial.jpg",
                                  caption: "VIRSA GHAR Punjabi Jutti edit",
                                  link_url: settings.instagram_url,
                                },
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl"
                        >
                          <Plus className="w-3 h-3" /> Add Tile
                        </button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {settings.instagram_posts.map((post, idx) => (
                          <div key={post.id || idx} className="p-3 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-[10px] uppercase tracking-wider text-gold-dark">
                                Tile #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setSettings({
                                    ...settings,
                                    instagram_posts: settings.instagram_posts.filter(
                                      (_, i) => i !== idx
                                    ),
                                  })
                                }
                                className="text-maroon hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                            <Field
                              label="Image URL"
                              value={post.image_url}
                              onChange={(v) => {
                                const next = [...settings.instagram_posts];
                                next[idx] = { ...post, image_url: v };
                                setSettings({ ...settings, instagram_posts: next });
                              }}
                            />
                            <Field
                              label="Caption"
                              value={post.caption}
                              onChange={(v) => {
                                const next = [...settings.instagram_posts];
                                next[idx] = { ...post, caption: v };
                                setSettings({ ...settings, instagram_posts: next });
                              }}
                            />
                            <Field
                              label="Instagram Link URL"
                              value={post.link_url}
                              onChange={(v) => {
                                const next = [...settings.instagram_posts];
                                next[idx] = { ...post, link_url: v };
                                setSettings({ ...settings, instagram_posts: next });
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">
                      Customer Reviews &amp; Recently Viewed Text
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <Field
                        label="Reviews Eyebrow"
                        value={settings.homepage_sections.reviews.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              reviews: { ...settings.homepage_sections.reviews, eyebrow: v },
                            },
                          })
                        }
                      />
                      <Field
                        label="Reviews Heading"
                        value={settings.homepage_sections.reviews.heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              reviews: { ...settings.homepage_sections.reviews, heading: v },
                            },
                          })
                        }
                      />
                    </div>
                    <TextAreaField
                      label="Reviews Side Note"
                      rows={2}
                      value={settings.homepage_sections.reviews.note}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          homepage_sections: {
                            ...settings.homepage_sections,
                            reviews: { ...settings.homepage_sections.reviews, note: v },
                          },
                        })
                      }
                    />
                    <div className="grid sm:grid-cols-3 gap-3">
                      <Field
                        label="Empty State Eyebrow"
                        value={settings.homepage_sections.reviews.empty_eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              reviews: {
                                ...settings.homepage_sections.reviews,
                                empty_eyebrow: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Empty State Heading"
                        value={settings.homepage_sections.reviews.empty_heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              reviews: {
                                ...settings.homepage_sections.reviews,
                                empty_heading: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Empty State CTA"
                        value={settings.homepage_sections.reviews.empty_cta_label}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              reviews: {
                                ...settings.homepage_sections.reviews,
                                empty_cta_label: v,
                              },
                            },
                          })
                        }
                      />
                    </div>
                    <TextAreaField
                      label="Empty State Message"
                      rows={2}
                      value={settings.homepage_sections.reviews.empty_body}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          homepage_sections: {
                            ...settings.homepage_sections,
                            reviews: { ...settings.homepage_sections.reviews, empty_body: v },
                          },
                        })
                      }
                    />
                    <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-neutral-100">
                      <Field
                        label="Recently Viewed Eyebrow"
                        value={settings.homepage_sections.recently_viewed.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              recently_viewed: {
                                ...settings.homepage_sections.recently_viewed,
                                eyebrow: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Recently Viewed Heading"
                        value={settings.homepage_sections.recently_viewed.heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              recently_viewed: {
                                ...settings.homepage_sections.recently_viewed,
                                heading: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Recently Viewed CTA"
                        value={settings.homepage_sections.recently_viewed.cta_label}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              recently_viewed: {
                                ...settings.homepage_sections.recently_viewed,
                                cta_label: v,
                              },
                            },
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">Newsletter Section</h2>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <Field
                        label="Eyebrow"
                        value={settings.homepage_sections.newsletter.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              newsletter: { ...settings.homepage_sections.newsletter, eyebrow: v },
                            },
                          })
                        }
                      />
                      <Field
                        label="Heading"
                        value={settings.homepage_sections.newsletter.heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              newsletter: { ...settings.homepage_sections.newsletter, heading: v },
                            },
                          })
                        }
                      />
                      <Field
                        label="Email Placeholder"
                        value={settings.homepage_sections.newsletter.email_placeholder}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              newsletter: {
                                ...settings.homepage_sections.newsletter,
                                email_placeholder: v,
                              },
                            },
                          })
                        }
                      />
                      <Field
                        label="Button Label"
                        value={settings.homepage_sections.newsletter.button_label}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            homepage_sections: {
                              ...settings.homepage_sections,
                              newsletter: {
                                ...settings.homepage_sections.newsletter,
                                button_label: v,
                              },
                            },
                          })
                        }
                      />
                    </div>
                    <TextAreaField
                      label="Description"
                      rows={2}
                      value={settings.homepage_sections.newsletter.description}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          homepage_sections: {
                            ...settings.homepage_sections,
                            newsletter: {
                              ...settings.homepage_sections.newsletter,
                              description: v,
                            },
                          },
                        })
                      }
                    />
                    <TextAreaField
                      label="Marketing Consent Checkbox Text"
                      rows={2}
                      value={settings.homepage_sections.newsletter.consent_text}
                      onChange={(v) =>
                        setSettings({
                          ...settings,
                          homepage_sections: {
                            ...settings.homepage_sections,
                            newsletter: {
                              ...settings.homepage_sections.newsletter,
                              consent_text: v,
                            },
                          },
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {/* 9. FOOTER & INNER PAGES & FAQS */}
              {section === "footer_pages" && (
                <div className="space-y-6 text-xs">
                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <h2 className="editorial-heading text-2xl">Footer Text</h2>
                    <TextAreaField
                      label="Footer Brand Description"
                      rows={2}
                      value={settings.footer.description}
                      onChange={(v) =>
                        setSettings({ ...settings, footer: { ...settings.footer, description: v } })
                      }
                    />
                    <div className="grid sm:grid-cols-3 gap-3">
                      <Field
                        label="Instagram Handle Label"
                        value={settings.footer.instagram_handle}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            footer: { ...settings.footer, instagram_handle: v },
                          })
                        }
                      />
                      <Field
                        label="Column 1 Heading"
                        value={settings.footer.shop_heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            footer: { ...settings.footer, shop_heading: v },
                          })
                        }
                      />
                      <Field
                        label="Column 2 Heading"
                        value={settings.footer.care_heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            footer: { ...settings.footer, care_heading: v },
                          })
                        }
                      />
                      <Field
                        label="Column 3 Heading"
                        value={settings.footer.about_heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            footer: { ...settings.footer, about_heading: v },
                          })
                        }
                      />
                      <Field
                        label="Copyright Suffix Text"
                        value={settings.footer.rights_text}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            footer: { ...settings.footer, rights_text: v },
                          })
                        }
                      />
                      <Field
                        label="Payment Badges (comma-separated)"
                        value={settings.footer.payment_badges.join(", ")}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            footer: {
                              ...settings.footer,
                              payment_badges: v
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean),
                            },
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Inner Pages Copy */}
                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-5">
                    <h2 className="editorial-heading text-2xl">
                      Storefront Inner Pages Headings &amp; Copy
                    </h2>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="p-3 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2">
                        <p className="font-medium uppercase tracking-wider">Shop All Page</p>
                        <Field
                          label="Page Title"
                          value={settings.website_pages.shop.title}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                shop: { ...settings.website_pages.shop, title: v },
                              },
                            })
                          }
                        />
                        <TextAreaField
                          label="Subtitle"
                          rows={2}
                          value={settings.website_pages.shop.subtitle}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                shop: { ...settings.website_pages.shop, subtitle: v },
                              },
                            })
                          }
                        />
                      </div>

                      <div className="p-3 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2">
                        <p className="font-medium uppercase tracking-wider">Bestsellers Page</p>
                        <Field
                          label="Page Title"
                          value={settings.website_pages.bestsellers.title}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                bestsellers: { ...settings.website_pages.bestsellers, title: v },
                              },
                            })
                          }
                        />
                        <TextAreaField
                          label="Subtitle"
                          rows={2}
                          value={settings.website_pages.bestsellers.subtitle}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                bestsellers: { ...settings.website_pages.bestsellers, subtitle: v },
                              },
                            })
                          }
                        />
                      </div>

                      <div className="p-3 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2">
                        <p className="font-medium uppercase tracking-wider">New Arrivals Page</p>
                        <Field
                          label="Page Title"
                          value={settings.website_pages.new_arrivals.title}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                new_arrivals: { ...settings.website_pages.new_arrivals, title: v },
                              },
                            })
                          }
                        />
                        <TextAreaField
                          label="Subtitle"
                          rows={2}
                          value={settings.website_pages.new_arrivals.subtitle}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                new_arrivals: {
                                  ...settings.website_pages.new_arrivals,
                                  subtitle: v,
                                },
                              },
                            })
                          }
                        />
                      </div>

                      <div className="p-3 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2">
                        <p className="font-medium uppercase tracking-wider">Contact Us Page</p>
                        <Field
                          label="Eyebrow"
                          value={settings.website_pages.contact.eyebrow}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                contact: { ...settings.website_pages.contact, eyebrow: v },
                              },
                            })
                          }
                        />
                        <Field
                          label="Heading"
                          value={settings.website_pages.contact.heading}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                contact: { ...settings.website_pages.contact, heading: v },
                              },
                            })
                          }
                        />
                        <TextAreaField
                          label="Subtitle"
                          rows={2}
                          value={settings.website_pages.contact.subtitle}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                contact: { ...settings.website_pages.contact, subtitle: v },
                              },
                            })
                          }
                        />
                      </div>

                      <div className="p-3 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2">
                        <p className="font-medium uppercase tracking-wider">Track Order Page</p>
                        <Field
                          label="Eyebrow"
                          value={settings.website_pages.track_order.eyebrow}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                track_order: { ...settings.website_pages.track_order, eyebrow: v },
                              },
                            })
                          }
                        />
                        <Field
                          label="Heading"
                          value={settings.website_pages.track_order.heading}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                track_order: { ...settings.website_pages.track_order, heading: v },
                              },
                            })
                          }
                        />
                        <TextAreaField
                          label="Subtitle"
                          rows={2}
                          value={settings.website_pages.track_order.subtitle}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                track_order: { ...settings.website_pages.track_order, subtitle: v },
                              },
                            })
                          }
                        />
                        <Field
                          label="Help Note"
                          value={settings.website_pages.track_order.help_text}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                track_order: {
                                  ...settings.website_pages.track_order,
                                  help_text: v,
                                },
                              },
                            })
                          }
                        />
                      </div>

                      <div className="p-3 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2">
                        <p className="font-medium uppercase tracking-wider">Size Guide Page &amp; Modal</p>
                        <Field
                          label="Eyebrow"
                          value={settings.website_pages.size_guide.eyebrow}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                size_guide: { ...settings.website_pages.size_guide, eyebrow: v },
                              },
                            })
                          }
                        />
                        <Field
                          label="Heading"
                          value={settings.website_pages.size_guide.heading}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                size_guide: { ...settings.website_pages.size_guide, heading: v },
                              },
                            })
                          }
                        />
                        <TextAreaField
                          label="Subtitle"
                          rows={2}
                          value={settings.website_pages.size_guide.subtitle}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                size_guide: { ...settings.website_pages.size_guide, subtitle: v },
                              },
                            })
                          }
                        />
                        <TextAreaField
                          label="Measurement Steps (one per line)"
                          rows={4}
                          value={settings.website_pages.size_guide.measure_steps.join("\n")}
                          onChange={(v) =>
                            setSettings({
                              ...settings,
                              website_pages: {
                                ...settings.website_pages,
                                size_guide: {
                                  ...settings.website_pages.size_guide,
                                  measure_steps: v.split("\n").filter(Boolean),
                                },
                              },
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="p-4 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-3">
                      <p className="font-medium uppercase tracking-wider">
                        Our Story Page Extras
                      </p>
                      <TextAreaField
                        label="Cultural Words Paragraph"
                        rows={2}
                        value={settings.website_pages.our_story.punjabi_paragraph}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            website_pages: {
                              ...settings.website_pages,
                              our_story: {
                                ...settings.website_pages.our_story,
                                punjabi_paragraph: v,
                              },
                            },
                          })
                        }
                      />
                      <div className="grid sm:grid-cols-3 gap-3">
                        {settings.website_pages.our_story.pillars.map((pil, idx) => (
                          <div key={idx} className="p-3 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-2">
                            <Field
                              label="Eyebrow"
                              value={pil.eyebrow}
                              onChange={(v) => {
                                const next = [...settings.website_pages.our_story.pillars];
                                next[idx] = { ...pil, eyebrow: v };
                                setSettings({
                                  ...settings,
                                  website_pages: {
                                    ...settings.website_pages,
                                    our_story: {
                                      ...settings.website_pages.our_story,
                                      pillars: next,
                                    },
                                  },
                                });
                              }}
                            />
                            <Field
                              label="Title"
                              value={pil.title}
                              onChange={(v) => {
                                const next = [...settings.website_pages.our_story.pillars];
                                next[idx] = { ...pil, title: v };
                                setSettings({
                                  ...settings,
                                  website_pages: {
                                    ...settings.website_pages,
                                    our_story: {
                                      ...settings.website_pages.our_story,
                                      pillars: next,
                                    },
                                  },
                                });
                              }}
                            />
                            <TextAreaField
                              label="Text"
                              rows={2}
                              value={pil.text}
                              onChange={(v) => {
                                const next = [...settings.website_pages.our_story.pillars];
                                next[idx] = { ...pil, text: v };
                                setSettings({
                                  ...settings,
                                  website_pages: {
                                    ...settings.website_pages,
                                    our_story: {
                                      ...settings.website_pages.our_story,
                                      pillars: next,
                                    },
                                  },
                                });
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* FAQs */}
                  <div className="p-6 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="editorial-heading text-2xl">
                        FAQs Page &amp; Questions ({settings.faqs.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            faqs: [
                              ...settings.faqs,
                              {
                                id: `faq-${Date.now()}`,
                                category: "General",
                                question: "New Question",
                                answer: "Answer here.",
                              },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl"
                      >
                        <Plus className="w-3 h-3" /> Add FAQ
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3">
                      <Field
                        label="FAQ Page Eyebrow"
                        value={settings.website_pages.faqs.eyebrow}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            website_pages: {
                              ...settings.website_pages,
                              faqs: { ...settings.website_pages.faqs, eyebrow: v },
                            },
                          })
                        }
                      />
                      <Field
                        label="FAQ Page Heading"
                        value={settings.website_pages.faqs.heading}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            website_pages: {
                              ...settings.website_pages,
                              faqs: { ...settings.website_pages.faqs, heading: v },
                            },
                          })
                        }
                      />
                      <Field
                        label="FAQ Page Subtitle"
                        value={settings.website_pages.faqs.subtitle}
                        onChange={(v) =>
                          setSettings({
                            ...settings,
                            website_pages: {
                              ...settings.website_pages,
                              faqs: { ...settings.website_pages.faqs, subtitle: v },
                            },
                          })
                        }
                      />
                    </div>

                    <div className="space-y-3 pt-2 border-t border-neutral-100">
                      {settings.faqs.map((faq, idx) => (
                        <div key={faq.id || idx} className="p-3 bg-[#FAF8F4] border border-neutral-200/80 rounded-xl space-y-2">
                          <div className="flex justify-between items-center gap-2">
                            <input
                              value={faq.category}
                              onChange={(e) => {
                                const next = [...settings.faqs];
                                next[idx] = { ...faq, category: e.target.value };
                                setSettings({ ...settings, faqs: next });
                              }}
                              className="px-2 py-1 bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)] text-[11px]"
                              placeholder="Category"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setSettings({
                                  ...settings,
                                  faqs: settings.faqs.filter((_, i) => i !== idx),
                                })
                              }
                              className="text-maroon hover:underline"
                            >
                              Delete FAQ
                            </button>
                          </div>
                          <Field
                            label="Question"
                            value={faq.question}
                            onChange={(v) => {
                              const next = [...settings.faqs];
                              next[idx] = { ...faq, question: v };
                              setSettings({ ...settings, faqs: next });
                            }}
                          />
                          <TextAreaField
                            label="Answer"
                            rows={2}
                            value={faq.answer}
                            onChange={(v) => {
                              const next = [...settings.faqs];
                              next[idx] = { ...faq, answer: v };
                              setSettings({ ...settings, faqs: next });
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-7 py-3 rounded-lg bg-maroon text-ivory hover:bg-maroon-dark transition-colors text-xs uppercase tracking-[0.18em] font-medium disabled:opacity-60"
                >
                  {saving ? "Publishing..." : "Save & Publish All Website Changes"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <label className="block">
      <span className="block pb-1 text-neutral-600">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 rounded-lg bg-[#FAF8F4] border border-neutral-200 text-charcoal focus:bg-white focus:outline-none focus:border-maroon transition-colors"
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  rows = 3,
  onChange,
}: {
  label: string;
  value: string;
  rows?: number;
  onChange: (val: string) => void;
}) {
  return (
    <label className="block">
      <span className="block pb-1 text-neutral-600">{label}</span>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 rounded-lg bg-[#FAF8F4] border border-neutral-200 text-charcoal focus:bg-white focus:outline-none focus:border-maroon transition-colors"
      />
    </label>
  );
}
