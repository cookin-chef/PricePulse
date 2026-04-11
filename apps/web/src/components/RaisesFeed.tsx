"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { INTEREST_CATEGORIES, BUCKET_LABELS } from "@pricepulse/shared";
import type { PTRaise, RaisesResponse } from "@pricepulse/shared";

// ─── Types ───────────────────────────────────────────────────────────────────

interface RaisesFeedProps {
  interests: string[];
}

// ─── Category filter chip ─────────────────────────────────────────────────────

function CategoryChip({
  id,
  label,
  emoji,
  color,
  active,
  count,
  onClick,
}: {
  id: string;
  label: string;
  emoji: string;
  color: string;
  active: boolean;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={
        active
          ? { borderColor: `${color}60`, backgroundColor: `${color}14`, color }
          : undefined
      }
      className={`
        inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold
        whitespace-nowrap transition-all duration-100
        ${
          active
            ? "shadow-[0_0_8px_rgba(0,0,0,0.2)]"
            : "border-border text-slate-400 hover:border-slate-500 hover:text-slate-200"
        }
      `}
    >
      <span>{emoji}</span>
      <span>{label}</span>
      {count > 0 && (
        <span
          className="ml-0.5 px-1.5 py-0 rounded-full text-[10px] font-bold"
          style={
            active
              ? { backgroundColor: `${color}30`, color }
              : { backgroundColor: "#334155", color: "#94A3B8" }
          }
        >
          {count}
        </span>
      )}
    </button>
  );
}

// ─── Raise row ────────────────────────────────────────────────────────────────

function RaiseRow({ raise, index }: { raise: PTRaise; index: number }) {
  function ratingVariant(
    r: string
  ): "buy" | "outperform" | "overweight" | "neutral" {
    const s = r.toLowerCase();
    if (s.includes("buy")) return "buy";
    if (s.includes("outperform")) return "outperform";
    if (s.includes("overweight")) return "overweight";
    return "neutral";
  }

  return (
    <tr className={`border-t border-border/50 ${index % 2 !== 0 ? "bg-navy-900/20" : ""}`}>
      <td className="px-4 py-3">
        <a
          href={raise.source_url || "#"}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-slate-100 hover:text-brand-green transition-colors text-sm"
        >
          {raise.ticker}
        </a>
        <span className="block text-slate-500 text-[11px] mt-0.5 truncate max-w-[140px]">
          {raise.company_name}
        </span>
      </td>
      <td className="px-4 py-3 text-slate-400 text-xs hidden sm:table-cell">
        {raise.firm}
      </td>
      <td className="px-4 py-3 text-right whitespace-nowrap">
        <span className="text-slate-500 line-through text-[11px]">${raise.old_pt}</span>
        <span className="text-brand-green font-bold text-sm ml-1.5">${raise.new_pt}</span>
      </td>
      <td className="px-4 py-3 text-right text-brand-green font-bold text-sm">
        +{raise.pct_change.toFixed(1)}%
      </td>
      <td className="px-4 py-3 text-center hidden md:table-cell">
        <Badge variant={ratingVariant(raise.rating)} className="text-[10px] py-0 whitespace-nowrap">
          {raise.rating}
        </Badge>
      </td>
      <td className="px-4 py-3 text-right text-slate-500 text-xs hidden lg:table-cell">
        ${raise.market_cap_b.toFixed(1)}B
      </td>
    </tr>
  );
}

// ─── Bucket section ───────────────────────────────────────────────────────────

function BucketSection({
  bucket,
  raises,
}: {
  bucket: 1 | 2 | 3;
  raises: PTRaise[];
}) {
  if (raises.length === 0) return null;

  const BORDER: Record<number, string> = {
    1: "border-blue-500/40",
    2: "border-violet-500/40",
    3: "border-orange-500/40",
  };
  const BADGE: Record<number, "bucket1" | "bucket2" | "bucket3"> = {
    1: "bucket1",
    2: "bucket2",
    3: "bucket3",
  };

  return (
    <div className="mb-8">
      <div className={`flex items-center gap-3 mb-4 pl-4 border-l-2 ${BORDER[bucket]}`}>
        <h3 className="text-slate-100 font-semibold text-sm">{BUCKET_LABELS[bucket]}</h3>
        <Badge variant={BADGE[bucket]} className="text-[10px]">
          {raises.length} raise{raises.length !== 1 ? "s" : ""}
        </Badge>
      </div>

      <div className="rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-navy-800/80 text-slate-500 text-[10px] uppercase tracking-wider">
              <th className="text-left px-4 py-3 font-medium">Ticker</th>
              <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">Firm</th>
              <th className="text-right px-4 py-3 font-medium">Price Target</th>
              <th className="text-right px-4 py-3 font-medium">Change</th>
              <th className="text-center px-4 py-3 font-medium hidden md:table-cell">Rating</th>
              <th className="text-right px-4 py-3 font-medium hidden lg:table-cell">Mkt Cap</th>
            </tr>
          </thead>
          <tbody>
            {raises.map((r, i) => (
              <RaiseRow key={`${r.ticker}-${r.firm}`} raise={r} index={i} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({
  activeFilter,
  totalRaises,
  onClearFilter,
}: {
  activeFilter: string | null;
  totalRaises: number;
  onClearFilter: () => void;
}) {
  if (totalRaises === 0) {
    return (
      <div className="text-center py-24">
        <div className="w-16 h-16 rounded-full bg-navy-800 border border-border flex items-center justify-center mx-auto mb-6">
          <svg className="w-7 h-7 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 12l5-5 5 5M7 16l5-5 5 5" />
          </svg>
        </div>
        <p className="text-slate-400 font-medium mb-2">No raises scraped yet today</p>
        <p className="text-slate-600 text-sm">
          Analyst PT data arrives at 6:30 AM ET on trading days.
        </p>
      </div>
    );
  }

  return (
    <div className="text-center py-16">
      <p className="text-slate-400 mb-3">
        No raises match{" "}
        <span className="text-brand-green font-medium">{activeFilter}</span>
        {" "}today.
      </p>
      <button
        onClick={onClearFilter}
        className="text-sm text-brand-green hover:text-green-400 transition-colors"
      >
        Show all raises
      </button>
    </div>
  );
}

// ─── Main feed ────────────────────────────────────────────────────────────────

export function RaisesFeed({ interests }: RaisesFeedProps) {
  const [raises, setRaises] = useState<PTRaise[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [date, setDate] = useState<string>("");

  useEffect(() => {
    async function load() {
      const today = new Date().toISOString().split("T")[0];
      try {
        const res = await fetch(`/api/raises?date=${today}`);
        const data: RaisesResponse = await res.json();
        setRaises(data.raises ?? []);
        setDate(data.date);
      } catch {
        setRaises([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Build interest categories user cares about
  const myCategories = INTEREST_CATEGORIES.filter((c) =>
    interests.includes(c.id)
  );

  // Count raises per category (by tags)
  const countForCategory = (catId: string) =>
    raises.filter((r) => (r.tags ?? []).includes(catId)).length;

  // Filter raises by active interest tab
  const filteredRaises =
    activeFilter === "all"
      ? raises.filter(
          (r) =>
            interests.length === 0 ||
            (r.tags ?? []).some((t) => interests.includes(t))
        )
      : raises.filter((r) => (r.tags ?? []).includes(activeFilter));

  const buckets: Record<1 | 2 | 3, PTRaise[]> = {
    1: filteredRaises.filter((r) => r.bucket === 1),
    2: filteredRaises.filter((r) => r.bucket === 2),
    3: filteredRaises.filter((r) => r.bucket === 3),
  };

  const formattedDate = date
    ? new Date(date + "T00:00:00Z").toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";

  const activeCategory = myCategories.find((c) => c.id === activeFilter);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Date + stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          {formattedDate && (
            <p className="text-slate-500 text-sm">{formattedDate}</p>
          )}
          <h2 className="text-slate-100 font-bold text-xl">
            Today&apos;s PT Raises
          </h2>
        </div>
        {raises.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-brand-green animate-pulse-slow" />
            <span className="text-brand-green text-sm font-semibold">
              {raises.length} raise{raises.length !== 1 ? "s" : ""} today
            </span>
          </div>
        )}
      </div>

      {/* Category filter row */}
      {myCategories.length > 0 && (
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 mb-6">
          <CategoryChip
            id="all"
            label="All"
            emoji="✦"
            color="#22C55E"
            active={activeFilter === "all"}
            count={raises.filter(
              (r) =>
                interests.length === 0 ||
                (r.tags ?? []).some((t) => interests.includes(t))
            ).length}
            onClick={() => setActiveFilter("all")}
          />
          {myCategories.map((cat) => (
            <CategoryChip
              key={cat.id}
              id={cat.id}
              label={cat.label}
              emoji={cat.emoji}
              color={cat.color}
              active={activeFilter === cat.id}
              count={countForCategory(cat.id)}
              onClick={() =>
                setActiveFilter(
                  activeFilter === cat.id ? "all" : cat.id
                )
              }
            />
          ))}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center gap-3 py-16 justify-center">
          <div className="w-5 h-5 border-2 border-brand-green border-t-transparent rounded-full animate-spin" />
          <span className="text-slate-400 text-sm">Loading today&apos;s data…</span>
        </div>
      ) : filteredRaises.length === 0 ? (
        <EmptyState
          activeFilter={activeCategory?.label ?? null}
          totalRaises={raises.length}
          onClearFilter={() => setActiveFilter("all")}
        />
      ) : (
        <div>
          {([1, 2, 3] as const).map((b) => (
            <BucketSection key={b} bucket={b} raises={buckets[b]} />
          ))}
        </div>
      )}
    </div>
  );
}
