'use client';

import { useEffect, useState, useCallback } from 'react';
import type { PTRaise } from '@pricepulse/shared';
import { CATEGORIES } from '@pricepulse/shared';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import RaiseCard from '@/components/RaiseCard';
import OnboardingModal from '@/components/OnboardingModal';
import InterestPicker from '@/components/InterestPicker';
import EmptyState from '@/components/EmptyState';

const CACHE_KEY_PREFIX = 'pp_upgrades_';
const CACHE_TTL = 6 * 60 * 60 * 1000;

function getClientCache(date: string): PTRaise[] | null {
  try {
    const raw = localStorage.getItem(`${CACHE_KEY_PREFIX}${date}`);
    if (!raw) return null;
    const { raises, fetched_at } = JSON.parse(raw);
    if (Date.now() - fetched_at > CACHE_TTL) {
      localStorage.removeItem(`${CACHE_KEY_PREFIX}${date}`);
      return null;
    }
    return raises;
  } catch {
    return null;
  }
}

function setClientCache(date: string, raises: PTRaise[]): void {
  try {
    localStorage.setItem(
      `${CACHE_KEY_PREFIX}${date}`,
      JSON.stringify({ raises, fetched_at: Date.now() }),
    );
  } catch {}
}

function clearClientCache(date: string): void {
  try {
    localStorage.removeItem(`${CACHE_KEY_PREFIX}${date}`);
  } catch {}
}

/** Last N trading days (Mon–Fri), most recent first. */
function recentTradingDays(n: number): string[] {
  const days: string[] = [];
  const cursor = new Date();
  while (days.length < n) {
    const day = cursor.getDay();
    if (day >= 1 && day <= 5) days.push(cursor.toISOString().slice(0, 10));
    cursor.setDate(cursor.getDate() - 1);
  }
  return days;
}

const TRADING_DAYS = recentTradingDays(30);

function fmtDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export default function HomePage() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const [raises, setRaises] = useState<PTRaise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  // Single slider: 0 = today only, N = last (N+1) trading days
  const [lookbackIndex, setLookbackIndex] = useState(0);

  // Fetch one date, optionally bypassing cache
  const fetchDate = useCallback(async (date: string, skipCache = false): Promise<PTRaise[]> => {
    if (!skipCache) {
      const cached = getClientCache(date);
      if (cached) return cached;
    }
    const res = await fetch(`/api/raises?date=${date}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const result: PTRaise[] = data.raises ?? [];
    setClientCache(date, result);
    return result;
  }, []);

  // Load all dates in the current lookback window
  const loadRange = useCallback(
    async (index: number, skipCache = false) => {
      setLoading(true);
      setError(null);
      try {
        const dates = TRADING_DAYS.slice(0, index + 1); // [today, ..., oldest]
        if (skipCache) dates.forEach(clearClientCache);

        const allRaises = await Promise.all(dates.map((d) => fetchDate(d, skipCache)));
        const flat = allRaises
          .flat()
          .sort((a, b) =>
            a.date === b.date ? a.ticker.localeCompare(b.ticker) : b.date.localeCompare(a.date),
          );
        setRaises(flat);
      } catch {
        setError('Failed to load upgrades. Please try again.');
        setRaises([]);
      } finally {
        setLoading(false);
      }
    },
    [fetchDate],
  );

  // First-visit detection + initial load (today only)
  useEffect(() => {
    const visited = localStorage.getItem('pp_visited');
    if (!visited) {
      setShowOnboarding(true);
      localStorage.setItem('pp_visited', 'true');
    } else {
      try {
        const saved = localStorage.getItem('pp_interests');
        if (saved) setInterests(JSON.parse(saved));
      } catch {}
    }
    loadRange(0);
  }, [loadRange]);

  const handleSliderChange = (index: number) => {
    setLookbackIndex(index);
    loadRange(index);
  };

  const handleRefresh = () => loadRange(lookbackIndex, true);

  const handleToday = () => {
    setLookbackIndex(0);
    loadRange(0, true);
  };

  const handleOnboardingComplete = (selected: string[]) => {
    setInterests(selected);
    localStorage.setItem('pp_interests', JSON.stringify(selected));
    setShowOnboarding(false);
  };

  const handleInterestChange = (ids: string[]) => {
    setInterests(ids);
    localStorage.setItem('pp_interests', JSON.stringify(ids));
  };

  const filtered =
    interests.length === 0
      ? raises
      : raises.filter((r) => r.tags.some((t) => interests.includes(t)));

  const isToday = lookbackIndex === 0;
  const oldestDate = TRADING_DAYS[lookbackIndex];
  const newestDate = TRADING_DAYS[0];

  const headingLabel = isToday
    ? "Today's PT Upgrades"
    : `PT Upgrades — ${fmtDate(oldestDate)} → ${fmtDate(newestDate)}`;

  const sliderLabel = isToday
    ? `Today (${fmtDate(newestDate)})`
    : `${fmtDate(oldestDate)} → ${fmtDate(newestDate)} (${lookbackIndex + 1} days)`;

  return (
    <>
      {showOnboarding && <OnboardingModal onComplete={handleOnboardingComplete} />}

      <Navbar />

      {/* ── Date range controls ── */}
      <div className="border-b border-white/10 bg-brand-navy/80 backdrop-blur sticky top-14 z-40">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          {/* Single slider */}
          <div className="flex-1 min-w-[200px]">
            <p className="text-xs text-white/50 mb-1.5">{sliderLabel}</p>
            <input
              type="range"
              min={0}
              max={TRADING_DAYS.length - 1}
              value={lookbackIndex}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              className="w-full accent-brand-green cursor-pointer"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={handleRefresh} disabled={loading} className="btn-outline text-sm disabled:opacity-40">
              Refresh
            </button>
            {!isToday && (
              <button onClick={handleToday} className="btn-outline text-sm">
                Today
              </button>
            )}
          </div>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <h1 className="text-xl font-bold text-white">{headingLabel}</h1>
            {!loading && !error && (
              <p className="text-white/35 text-sm mt-0.5">
                {filtered.length} upgrade{filtered.length !== 1 ? 's' : ''}
                {interests.length > 0
                  ? ` in ${interests.length} sector${interests.length !== 1 ? 's' : ''}`
                  : ''}
              </p>
            )}
          </div>

          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className={`btn-outline text-sm flex items-center gap-1.5 self-start sm:self-auto ${
              interests.length > 0 ? 'border-brand-green/40 text-brand-green' : ''
            }`}
          >
            <span>Sectors</span>
            {interests.length > 0 && (
              <span className="bg-brand-green text-brand-navy text-xs font-bold px-1.5 py-0.5 rounded-full">
                {interests.length}
              </span>
            )}
          </button>
        </div>

        {/* Sector filter panel */}
        {filterOpen && (
          <div className="mb-5 p-4 bg-white/5 border border-white/10 rounded-xl animate-fade-in">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-white/60">Filter by sector</p>
              {interests.length > 0 && (
                <button
                  onClick={() => handleInterestChange([])}
                  className="text-xs text-white/35 hover:text-white transition-colors"
                >
                  Clear all
                </button>
              )}
            </div>
            <InterestPicker selected={interests} onChange={handleInterestChange} />
          </div>
        )}

        {/* Active sector chips */}
        {!filterOpen && interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {interests.map((id) => {
              const cat = CATEGORIES.find((c) => c.id === id);
              return cat ? (
                <button
                  key={id}
                  onClick={() => handleInterestChange(interests.filter((i) => i !== id))}
                  className="badge bg-brand-green/15 text-brand-green hover:bg-red-500/20 hover:text-red-400 transition-colors"
                >
                  {cat.icon} {cat.label} ×
                </button>
              ) : null;
            })}
          </div>
        )}

        {/* Feed */}
        {loading ? (
          <div className="grid gap-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="card animate-pulse" style={{ animationDelay: `${i * 60}ms` }}>
                <div className="flex justify-between">
                  <div className="space-y-2">
                    <div className="h-4 w-24 bg-white/10 rounded" />
                    <div className="h-3 w-40 bg-white/5 rounded" />
                  </div>
                  <div className="h-8 w-16 bg-white/10 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="card border-red-500/30 text-red-400 text-center py-8">{error}</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            message={
              interests.length > 0
                ? 'No upgrades in your selected sectors'
                : isToday
                ? 'No upgrades found today'
                : 'No upgrades in this range'
            }
            subMessage={
              interests.length > 0
                ? 'Try clearing your sector filters.'
                : isToday
                ? 'Data is scraped at 5:30 AM PST on trading days.'
                : 'Try expanding the slider to cover more days.'
            }
          />
        ) : (
          <div className="grid gap-3">
            {filtered.map((r) => (
              <RaiseCard key={`${r.ticker}-${r.firm}-${r.date}`} raise={r} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
