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

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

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

/** All trading days (Mon–Fri) between start and end, newest first. */
function tradingDaysBetween(start: string, end: string): string[] {
  const days: string[] = [];
  const cursor = new Date(`${end}T12:00:00Z`);
  const startTime = new Date(`${start}T12:00:00Z`).getTime();
  while (cursor.getTime() >= startTime) {
    const day = cursor.getUTCDay();
    if (day >= 1 && day <= 5) days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return days;
}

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
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);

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

  const loadRange = useCallback(
    async (start: string, end: string, skipCache = false) => {
      setLoading(true);
      setError(null);
      try {
        const dates = tradingDaysBetween(start, end);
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
    const today = todayStr();
    setStartDate(today);
    setEndDate(today);
    loadRange(today, today);
  }, [loadRange]);

  const handleStartChange = (val: string) => {
    setStartDate(val);
    if (val <= endDate) loadRange(val, endDate);
  };

  const handleEndChange = (val: string) => {
    setEndDate(val);
    if (startDate <= val) loadRange(startDate, val);
  };

  const handleRefresh = () => loadRange(startDate, endDate, true);

  const handleToday = () => {
    const today = todayStr();
    setStartDate(today);
    setEndDate(today);
    loadRange(today, today, true);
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

  const today = todayStr();
  const isToday = startDate === today && endDate === today;

  const headingLabel = isToday
    ? "Today's PT Upgrades"
    : startDate === endDate
    ? `PT Upgrades — ${fmtDate(startDate)}`
    : `PT Upgrades — ${fmtDate(startDate)} → ${fmtDate(endDate)}`;

  return (
    <>
      {showOnboarding && <OnboardingModal onComplete={handleOnboardingComplete} />}

      <Navbar />

      {/* ── Date range controls ── */}
      <div className="border-b border-white/10 bg-brand-navy/80 backdrop-blur sticky top-14 z-40">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 flex-wrap flex-1">
            <span className="text-xs text-white/50 shrink-0">From</span>
            <input
              type="date"
              value={startDate}
              max={endDate}
              onChange={(e) => handleStartChange(e.target.value)}
              className="bg-white/10 border border-white/20 rounded px-3 py-1.5 text-sm text-white outline-none focus:border-brand-green/60 cursor-pointer"
            />
            <span className="text-xs text-white/50 shrink-0">to</span>
            <input
              type="date"
              value={endDate}
              min={startDate}
              max={today}
              onChange={(e) => handleEndChange(e.target.value)}
              className="bg-white/10 border border-white/20 rounded px-3 py-1.5 text-sm text-white outline-none focus:border-brand-green/60 cursor-pointer"
            />
          </div>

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
                ? 'Check back after market open.'
                : 'Try expanding your date range.'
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
