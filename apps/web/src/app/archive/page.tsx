'use client';

import { useEffect, useState, useCallback } from 'react';
import type { PTRaise } from '@pricepulse/shared';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import RaiseCard from '@/components/RaiseCard';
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

/** Generate the last N trading days (Mon–Fri) relative to today. */
function recentTradingDays(n: number): string[] {
  const days: string[] = [];
  const cursor = new Date();
  while (days.length < n) {
    const day = cursor.getDay();
    if (day >= 1 && day <= 5) {
      days.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return days;
}

export default function ArchivePage() {
  const tradingDays = recentTradingDays(20);
  const [selectedDate, setSelectedDate] = useState(tradingDays[0]);
  const [raises, setRaises] = useState<PTRaise[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRaises = useCallback(async (date: string) => {
    setLoading(true);
    setError(null);

    const cached = getClientCache(date);
    if (cached) {
      setRaises(cached);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/raises?date=${date}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRaises(data.raises ?? []);
      setClientCache(date, data.raises ?? []);
    } catch {
      setError('Failed to load data for this date.');
      setRaises([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRaises(selectedDate);
  }, [selectedDate, loadRaises]);

  const dateLabel = new Date(selectedDate + 'T12:00:00Z').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-6">Archive</h1>

        {/* Date picker */}
        <div className="flex flex-wrap gap-2 mb-8">
          {tradingDays.map((d) => {
            const label = new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            });
            return (
              <button
                key={d}
                onClick={() => setSelectedDate(d)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  d === selectedDate
                    ? 'bg-brand-green text-brand-navy'
                    : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10 border border-white/10'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Selected date header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">{dateLabel}</h2>
            {!loading && raises.length > 0 && (
              <p className="text-white/40 text-sm mt-0.5">
                {raises.length} upgrade{raises.length !== 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>

        {/* Raises */}
        {loading ? (
          <div className="grid gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card animate-pulse">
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
        ) : raises.length === 0 ? (
          <EmptyState
            message="No upgrades on this date"
            subMessage="Data may not be available for older dates, or no qualifying upgrades were found."
          />
        ) : (
          <div className="grid gap-3">
            {raises.map((r) => (
              <RaiseCard key={`${r.ticker}-${r.firm}`} raise={r} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
