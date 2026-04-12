'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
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

function getWeekdaysInRange(start: string, end: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${start}T12:00:00Z`);
  const endDate = new Date(`${end}T12:00:00Z`);

  while (cursor <= endDate) {
    const day = cursor.getUTCDay();
    if (day >= 1 && day <= 5) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return dates;
}

export default function HomePage() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(TRADING_DAYS[0]);
  const [raises, setRaises] = useState<PTRaise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [rangeMode, setRangeMode] = useState(false);
  const [rangeDraftStart, setRangeDraftStart] = useState<string | null>(null);
  const [rangeDraftEnd, setRangeDraftEnd] = useState<string | null>(null);
  const [activeRange, setActiveRange] = useState<{ start: string; end: string } | null>(null);
  const dateBarRef = useRef<HTMLDivElement>(null);

  const fetchRaisesForDate = useCallback(async (date: string) => {
    const cached = getClientCache(date);
    if (cached) {
      return cached;
    }

    const res = await fetch(`/api/raises?date=${date}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const dateRaises = data.raises ?? [];
    setClientCache(date, dateRaises);
    return dateRaises;
  }, []);

  const loadRaisesForDate = useCallback(
    async (date: string) => {
      setLoading(true);
      setError(null);
      try {
        const dateRaises = await fetchRaisesForDate(date);
        setRaises(dateRaises);
      } catch {
        setError('Failed to load upgrades. Please try again.');
        setRaises([]);
      } finally {
        setLoading(false);
      }
    },
    [fetchRaisesForDate],
  );

  const loadRaisesForRange = useCallback(
    async (start: string, end: string) => {
      setLoading(true);
      setError(null);
      try {
        const dates = getWeekdaysInRange(start, end);
        const allRaises = await Promise.all(dates.map((d) => fetchRaisesForDate(d)));
        setRaises(
          allRaises
            .flat()
            .sort((a, b) => (a.date === b.date ? a.ticker.localeCompare(b.ticker) : b.date.localeCompare(a.date))),
        );
      } catch {
        setError('Failed to load upgrades. Please try again.');
        setRaises([]);
      } finally {
        setLoading(false);
      }
    },
    [fetchRaisesForDate],
  );

  const loadRaises = useCallback(async (date: string) => {
    setActiveRange(null);
    setRangeDraftStart(null);
    setRangeDraftEnd(null);
    setRangeMode(false);
    await loadRaisesForDate(date);
  }, [loadRaisesForDate]);

  // First-visit detection + initial data load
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
    loadRaisesForDate(TRADING_DAYS[0]);
  }, [loadRaisesForDate]);

  const handleDateSelect = (date: string) => {
    setSelectedDate(date);
    loadRaises(date);
  };

  const handleRangePick = async (date: string) => {
    if (!rangeDraftStart || rangeDraftEnd) {
      setRangeDraftStart(date);
      setRangeDraftEnd(null);
      setError(null);
      return;
    }

    const start = date < rangeDraftStart ? date : rangeDraftStart;
    const end = date < rangeDraftStart ? rangeDraftStart : date;
    setRangeDraftStart(start);
    setRangeDraftEnd(end);
    setSelectedDate(end);
    setActiveRange({ start, end });
    setRangeMode(false);
    await loadRaisesForRange(start, end);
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

  const isToday = !activeRange && selectedDate === TRADING_DAYS[0];

  const dateLabel = new Date(selectedDate + 'T12:00:00Z').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const rangeLabel =
    activeRange &&
    `${new Date(`${activeRange.start}T12:00:00Z`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })} - ${new Date(`${activeRange.end}T12:00:00Z`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })}`;

  return (
    <>
      {showOnboarding && <OnboardingModal onComplete={handleOnboardingComplete} />}

      <Navbar />

      {/* ── Date scroller ── */}
      <div className="border-b border-white/8 bg-brand-navy/80 backdrop-blur sticky top-14 z-40">
        <div className="max-w-5xl mx-auto px-4 pt-3">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <button
              onClick={() => {
                setRangeMode((prev) => !prev);
                setRangeDraftStart(null);
                setRangeDraftEnd(null);
                setError(null);
              }}
              className={`btn-outline text-sm ${rangeMode ? 'border-brand-green/40 text-brand-green' : ''}`}
            >
              {rangeMode ? 'Cancel range' : 'Select range'}
            </button>
            {activeRange && (
              <button
                onClick={() => handleDateSelect(TRADING_DAYS[0])}
                className="text-sm text-white/55 hover:text-white transition-colors"
              >
                Clear range
              </button>
            )}
            {rangeMode && (
              <p className="text-xs text-white/50">
                {rangeDraftStart
                  ? 'Pick an end date from the chips below.'
                  : 'Pick a start date from the chips below.'}
              </p>
            )}
          </div>

          <div
            ref={dateBarRef}
            className="flex gap-2 overflow-x-auto pb-3 scrollbar-hide"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {TRADING_DAYS.map((d, i) => {
              const inDraftRange =
                rangeDraftStart && rangeDraftEnd && d >= rangeDraftStart && d <= rangeDraftEnd;
              const inActiveRange = activeRange && d >= activeRange.start && d <= activeRange.end;
              const active = (!activeRange && d === selectedDate) || !!inDraftRange || !!inActiveRange;
              const label =
                i === 0
                  ? 'Today'
                  : i === 1
                  ? 'Yesterday'
                  : new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    });

              return (
                <button
                  key={d}
                  onClick={() => (rangeMode ? handleRangePick(d) : handleDateSelect(d))}
                  className={`shrink-0 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-brand-green text-brand-navy'
                      : 'bg-white/5 text-white/55 hover:text-white hover:bg-white/10 border border-white/10'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <h1 className="text-xl font-bold text-white">
              {activeRange ? `PT Upgrades — ${rangeLabel}` : isToday ? "Today's PT Upgrades" : `Upgrades — ${dateLabel}`}
            </h1>
            {!loading && !error && (
              <p className="text-white/35 text-sm mt-0.5">
                {filtered.length} upgrade{filtered.length !== 1 ? 's' : ''}
                {interests.length > 0 ? ` in ${interests.length} sector${interests.length !== 1 ? 's' : ''}` : ''}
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
                : activeRange
                ? 'No upgrades in this range'
                : isToday
                ? 'No upgrades found today'
                : 'No upgrades on this date'
            }
            subMessage={
              interests.length > 0
                ? 'Try clearing your sector filters.'
                : activeRange
                ? 'Try expanding your date range.'
                : isToday
                ? 'Data is scraped at 5:30 AM PST on trading days.'
                : 'No qualifying PT raises were found for this date.'
            }
          />
        ) : (
          <div className="grid gap-3">
            {filtered.map((r) => (
              <RaiseCard key={`${r.ticker}-${r.firm}`} raise={r} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
