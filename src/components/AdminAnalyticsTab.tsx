"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Clock,
  Heart,
  MousePointerClick,
  RefreshCw,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import type { SiteAnalyticsReport } from "@/lib/analytics";

const cardCls =
  "bg-white border border-neutral-200/80 rounded-2xl shadow-[0_1px_2px_rgba(24,24,27,0.03)]";

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return "0s";
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
}

export function AdminAnalyticsTab() {
  const [days, setDays] = useState<number>(30);
  const [report, setReport] = useState<SiteAnalyticsReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  const loadAnalytics = useCallback(async (selectedDays: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/analytics?days=${selectedDays}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setError("Unable to load analytics report.");
        return;
      }
      const data = (await res.json()) as SiteAnalyticsReport;
      setReport(data);
    } catch {
      setError("Network error while loading analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics(days);
  }, [days, loadAnalytics]);

  const k = report?.kpis;
  const maxHourEvents = Math.max(
    1,
    ...(report?.hourlyActivity.map((h) => h.events) || [1])
  );

  return (
    <div className="space-y-6">
      {/* Header & Date Filter */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-500">
            Behavior &amp; Conversion Intelligence
          </p>
          <h1 className="editorial-heading text-3xl sm:text-4xl font-medium">
            Site Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-white border border-neutral-200 rounded-xl p-1 gap-1">
            {[
              { label: "7 Days", value: 7 },
              { label: "30 Days", value: 30 },
              { label: "90 Days", value: 90 },
              { label: "1 Year", value: 365 },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDays(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  days === opt.value
                    ? "bg-charcoal text-ivory"
                    : "text-neutral-600 hover:text-charcoal"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadAnalytics(days)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-neutral-200 text-xs font-medium text-charcoal hover:border-charcoal transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {loading && !report && (
        <div className={`${cardCls} p-10 text-center text-sm text-neutral-500`}>
          Crunching visitor behavior, clicks, dwell time &amp; conversion signals...
        </div>
      )}

      {report && k && (
        <>
          {/* 1. Primary Behavioral KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`${cardCls} p-5 space-y-1.5`}>
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-[11px] uppercase tracking-wider">Visitors &amp; Sessions</span>
                <Users className="w-4 h-4 text-maroon" />
              </div>
              <p className="text-2xl sm:text-3xl font-semibold text-charcoal tabular-nums">
                {k.uniqueVisitors.toLocaleString("en-IN")}
              </p>
              <p className="text-[11px] text-neutral-500 tabular-nums">
                {k.sessions.toLocaleString("en-IN")} sessions · {k.pageviews.toLocaleString("en-IN")} pageviews
              </p>
            </div>

            <div className={`${cardCls} p-5 space-y-1.5`}>
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-[11px] uppercase tracking-wider">Avg Engagement</span>
                <Clock className="w-4 h-4 text-gold-dark" />
              </div>
              <p className="text-2xl sm:text-3xl font-semibold text-charcoal tabular-nums">
                {formatDuration(k.avgSessionDurationSec)}
              </p>
              <p className="text-[11px] text-neutral-500 tabular-nums">
                {formatDuration(k.avgTimeOnPageSec)} / page · {k.avgScrollPct}% avg scroll
              </p>
            </div>

            <div className={`${cardCls} p-5 space-y-1.5`}>
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-[11px] uppercase tracking-wider">Shopping Intent</span>
                <Heart className="w-4 h-4 text-maroon" />
              </div>
              <p className="text-2xl sm:text-3xl font-semibold text-charcoal tabular-nums">
                {k.addToCarts.toLocaleString("en-IN")}
                <span className="text-sm font-normal text-neutral-400 ml-1.5">bags</span>
              </p>
              <p className="text-[11px] text-neutral-500 tabular-nums">
                {k.productViews} product views · {k.wishlistSaves} wishlist saves
              </p>
            </div>

            <div className={`${cardCls} p-5 space-y-1.5`}>
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-[11px] uppercase tracking-wider">Store Conversion</span>
                <TrendingUp className="w-4 h-4 text-emerald-700" />
              </div>
              <p className="text-2xl sm:text-3xl font-semibold text-emerald-700 tabular-nums">
                {k.conversionRatePct}%
              </p>
              <p className="text-[11px] text-neutral-500 tabular-nums">
                {k.ordersCompleted} orders · {k.bounceRatePct}% bounce rate
              </p>
            </div>
          </div>

          {/* 2. Automated Business Growth Recommendations */}
          <div className={`${cardCls} p-6 space-y-4`}>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-maroon" />
              <h2 className="text-sm font-semibold text-charcoal">
                Actionable Insights to Grow Sales
              </h2>
            </div>
            <div className="grid md:grid-cols-2 gap-3">
              {report.recommendations.map((rec, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border text-xs space-y-1 ${
                    rec.priority === "high"
                      ? "bg-amber-50/70 border-amber-200/80"
                      : rec.priority === "positive"
                      ? "bg-emerald-50/60 border-emerald-200/80"
                      : "bg-[#FAF8F4] border-neutral-200"
                  }`}
                >
                  <p className="font-semibold text-charcoal">{rec.title}</p>
                  <p className="text-neutral-600 leading-relaxed">{rec.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Conversion Funnel + Section Click Share */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className={`${cardCls} lg:col-span-7 p-6 space-y-4`}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-maroon" />
                  Customer Journey Funnel
                </h2>
                <span className="text-[11px] text-neutral-400">
                  {k.totalClicks.toLocaleString("en-IN")} total clicks tracked
                </span>
              </div>

              <div className="space-y-3">
                {report.funnel.map((step) => (
                  <div key={step.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-charcoal">{step.stage}</span>
                      <span className="tabular-nums text-neutral-600">
                        <strong className="text-charcoal">{step.count.toLocaleString("en-IN")}</strong>{" "}
                        <span className="text-neutral-400">({step.pctOfVisits}%)</span>
                      </span>
                    </div>
                    <div className="h-2.5 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-maroon to-gold transition-all duration-500 rounded-full"
                        style={{ width: `${Math.max(step.count > 0 ? 3 : 0, Math.min(100, step.pctOfVisits))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`${cardCls} lg:col-span-5 p-6 space-y-4`}>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
                  <MousePointerClick className="w-4 h-4 text-gold-dark" />
                  Clicks by Page Section
                </h2>
                <span className="text-[11px] text-neutral-400">
                  WhatsApp: {k.whatsappClicks}
                </span>
              </div>

              {report.sectionBreakdown.length === 0 ? (
                <p className="text-xs text-neutral-500 py-8 text-center">
                  No storefront click sections recorded yet in this period.
                </p>
              ) : (
                <div className="space-y-3">
                  {report.sectionBreakdown.map((sec) => (
                    <div key={sec.section} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-medium text-charcoal truncate pr-2">
                          {sec.section}
                        </span>
                        <span className="tabular-nums text-neutral-500 shrink-0">
                          {sec.clicks} clicks ({sec.sharePct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-charcoal rounded-full"
                          style={{ width: `${Math.max(4, sec.sharePct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 4. Where Shoppers Spent More Time (Page Dwell Leaderboard) & Click Heatmap */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className={`${cardCls} p-6 space-y-4`}>
              <div>
                <h2 className="text-sm font-semibold text-charcoal">
                  Where Shoppers Spent More Time
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Active dwell time (tab-hidden idle paused) &amp; scroll depth per route
                </p>
              </div>
              {report.topPages.length === 0 ? (
                <p className="text-xs text-neutral-500 py-6 text-center">No page visits yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-neutral-100 text-[11px] uppercase tracking-wider text-neutral-400 text-left">
                        <th className="py-2 pr-3 font-medium">Page</th>
                        <th className="py-2 px-2 font-medium text-right">Views</th>
                        <th className="py-2 px-2 font-medium text-right">Avg Time</th>
                        <th className="py-2 px-2 font-medium text-right">Scroll</th>
                        <th className="py-2 pl-2 font-medium text-right">Clicks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {report.topPages.map((pg) => (
                        <tr key={pg.path} className="hover:bg-[#FAF8F4]">
                          <td className="py-2.5 pr-3 font-medium text-charcoal max-w-[180px] truncate">
                            {pg.path}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-neutral-600">
                            {pg.views}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums font-medium text-maroon">
                            {formatDuration(pg.avgTimeSec)}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-neutral-600">
                            {pg.avgScrollPct}%
                          </td>
                          <td className="py-2.5 pl-2 text-right tabular-nums text-neutral-600">
                            {pg.clicks}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className={`${cardCls} p-6 space-y-4`}>
              <div>
                <h2 className="text-sm font-semibold text-charcoal">
                  Exact Click Heatmap (Top Buttons &amp; Links)
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Most clicked navigation items, CTAs, category cards &amp; filters
                </p>
              </div>
              {report.topClicks.length === 0 ? (
                <p className="text-xs text-neutral-500 py-6 text-center">No clicks recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-neutral-100 text-[11px] uppercase tracking-wider text-neutral-400 text-left">
                        <th className="py-2 pr-3 font-medium">Clicked Element</th>
                        <th className="py-2 px-2 font-medium">Section</th>
                        <th className="py-2 pl-2 font-medium text-right">Clicks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {report.topClicks.map((c, idx) => (
                        <tr key={`${c.label}-${idx}`} className="hover:bg-[#FAF8F4]">
                          <td className="py-2.5 pr-3 max-w-[200px]">
                            <p className="font-medium text-charcoal truncate">{c.label}</p>
                            {c.targetUrl && (
                              <p className="text-[10px] text-neutral-400 truncate">
                                → {c.targetUrl}
                              </p>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-neutral-500 truncate max-w-[130px]">
                            {c.section}
                          </td>
                          <td className="py-2.5 pl-2 text-right tabular-nums font-semibold text-charcoal">
                            {c.clicks}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* 5. Which Juttis Customers Liked Most */}
          <div className={`${cardCls} p-6 space-y-4`}>
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-charcoal">
                  Most-Liked Juttis (Product Interest &amp; Bag Conversion)
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Ranked by combined product page views, Quick Views, wishlist saves &amp; add-to-cart actions
                </p>
              </div>
            </div>

            {report.mostLikedProducts.length === 0 ? (
              <p className="text-xs text-neutral-500 py-6 text-center">
                Product interaction signals will appear as shoppers view and wishlist pairs.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-neutral-100 text-[11px] uppercase tracking-wider text-neutral-400 text-left">
                      <th className="py-2 pr-3 font-medium">Jutti</th>
                      <th className="py-2 px-2 font-medium text-right">Views</th>
                      <th className="py-2 px-2 font-medium text-right">Quick View</th>
                      <th className="py-2 px-2 font-medium text-right">Wishlist</th>
                      <th className="py-2 px-2 font-medium text-right">Add to Bag</th>
                      <th className="py-2 pl-2 font-medium text-right">View→Bag %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {report.mostLikedProducts.map((p) => (
                      <tr key={p.productId} className="hover:bg-[#FAF8F4]">
                        <td className="py-2.5 pr-3 font-medium text-charcoal">
                          {p.productName}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-neutral-600">
                          {p.views}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-neutral-600">
                          {p.quickViews}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-maroon font-medium">
                          {p.wishlists}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-emerald-700 font-semibold">
                          {p.addToCarts}
                        </td>
                        <td className="py-2.5 pl-2 text-right tabular-nums text-neutral-600">
                          {p.cartRatePct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 6. Search Demand, Traffic Sources & Devices */}
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Search Demand */}
            <div className={`${cardCls} p-6 space-y-4`}>
              <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
                <Search className="w-4 h-4 text-maroon" />
                Top Search Queries
              </h2>
              {report.searchDemand.length === 0 ? (
                <p className="text-xs text-neutral-500 py-4">No search queries tracked yet.</p>
              ) : (
                <div className="space-y-2.5 text-xs">
                  {report.searchDemand.map((s) => (
                    <div
                      key={s.query}
                      className="flex items-center justify-between py-1.5 border-b border-neutral-100 last:border-0"
                    >
                      <span className="font-medium text-charcoal truncate pr-2">
                        &ldquo;{s.query}&rdquo;
                      </span>
                      <span className="tabular-nums text-neutral-500 shrink-0">
                        {s.searches}×
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {report.styleDemand.length > 0 && (
                <div className="pt-3 border-t border-neutral-100 space-y-2">
                  <p className="text-[11px] uppercase tracking-wider text-neutral-400">
                    Popular Styles &amp; Categories
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {report.styleDemand.slice(0, 6).map((st) => (
                      <span
                        key={st.name}
                        className="px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-neutral-200 text-[11px] text-charcoal"
                      >
                        {st.name} ({st.interactions})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Devices */}
            <div className={`${cardCls} p-6 space-y-4`}>
              <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-gold-dark" />
                Devices &amp; Sources
              </h2>
              <div className="space-y-3 text-xs">
                {report.devices.map((d) => (
                  <div key={d.device} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="capitalize font-medium text-charcoal">{d.device}</span>
                      <span className="tabular-nums text-neutral-500">
                        {d.sessions} ({d.sharePct}%) · avg {formatDuration(d.avgTimeSec)}
                      </span>
                    </div>
                    <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-maroon rounded-full"
                        style={{ width: `${Math.max(4, d.sharePct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-neutral-100 space-y-2">
                <p className="text-[11px] uppercase tracking-wider text-neutral-400">
                  Where Visitors Came From
                </p>
                <div className="space-y-1.5 text-xs">
                  {report.trafficSources.map((src) => (
                    <div key={src.source} className="flex justify-between">
                      <span className="text-charcoal truncate pr-2">{src.source}</span>
                      <span className="tabular-nums text-neutral-500 shrink-0">
                        {src.sessions} ({src.sharePct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Peak Shopping Hours (IST) */}
            <div className={`${cardCls} p-6 space-y-4`}>
              <div>
                <h2 className="text-sm font-semibold text-charcoal flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-700" />
                  Peak Shopping Hours (IST)
                </h2>
                <p className="text-[11px] text-neutral-400">
                  Best hours to launch new drops or Instagram stories
                </p>
              </div>
              <div className="grid grid-cols-12 gap-1 items-end h-32 pt-2">
                {report.hourlyActivity.map((h) => {
                  const pct = Math.max(h.events > 0 ? 10 : 4, Math.round((h.events / maxHourEvents) * 100));
                  return (
                    <div
                      key={h.hourIst}
                      title={`${h.label}: ${h.events} events`}
                      className="flex flex-col items-center justify-end h-full group"
                    >
                      <div
                        className={`w-full rounded-t transition-colors ${
                          h.events > 0
                            ? "bg-maroon/80 group-hover:bg-maroon"
                            : "bg-neutral-100"
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between text-[10px] text-neutral-400 tabular-nums">
                <span>12AM</span>
                <span>6AM</span>
                <span>12PM</span>
                <span>6PM</span>
                <span>11PM</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
