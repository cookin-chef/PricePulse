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
const CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours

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
  } catch {
    // localStorage can be full — ignore
  }
}

export default function HomePage() {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const [raises, setRaises] = useState<PTRaise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  const today = todayStr();

  // Load raises from cache or API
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
    } catch (e) {
      setError('Failed to load upgrades. Please try again.');
      setRaises([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // First-visit detection
  useEffect(() => {
    const visited = localStorage.getItem('pp_visited');
    if (!visited) {
      setShowOnboarding(true);
      localStorage.setItem('pp_visited', 'true');
    } else {
      try {
        const saved = localStorage.getItem('pp_interests');
        if (saved) setInterests(JSON.parse(saved));
      } catch {
        // ignore
      }
    }
    loadRaises(today);
  }, [loadRaises, today]);

  const handleOnboardingComplete = (selected: string[]) => {
    setInterests(selected);
    localStorage.setItem('pp_interests', JSON.stringify(selected));
    setShowOnboarding(false);
  };

  const handleInterestChange = (ids: string[]) => {
    setInterests(ids);
    localStorage.setItem('pp_interests', JSON.stringify(ids));
  };

  // Filter raises by interests
  const filtered =
    interests.length === 0
      ? raises
      : raises.filter((r) => r.tags.some((t) => interests.includes(t)));

  // Format today's date nicely
  const dateLabel = new Date(today + 'T12:00:00Z').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <>
      {showOnboarding && <OnboardingModal onComplete={handleOnboardingComplete} />}

      <Navbar />

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">Today&apos;s PT Upgrades</h1>
            <p className="text-white/40 text-sm mt-0.5">{dateLabel}</p>
          </div>

          <div className="flex items-center gap-2">
            {raises.length > 0 && (
              <span className="badge bg-brand-green/20 text-brand-green">
                {filtered.length} upgrade{filtered.length !== 1 ? 's' : ''}
              </span>
            )}
            <button
              onClick={() => setFilterOpen(!filterOpen)}
              className={`btn-outline text-sm flex items-center gap-1.5 ${
                interests.length > 0 ? 'border-brand-green/40 text-brand-green' : ''
              }`}
            >
              <span>Filters</span>
              {interests.length > 0 && (
                <span className="bg-brand-green text-brand-navy text-xs font-bold px-1.5 py-0.5 rounded-full">
                  {interests.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Interest filter panel */}
        {filterOpen && (
          <div className="mb-6 p-4 bg-white/5 border border-white/10 rounded-xl animate-fade-in">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-white/70">Filter by sector</p>
              {interests.length > 0 && (
                <button
                  onClick={() => handleInterestChange([])}
                  className="text-xs text-white/40 hover:text-white transition-colors"
                >
                  Clear all
                </button>
              )}
            </div>
            <InterestPicker selected={interests} onChange={handleInterestChange} />
          </div>
        )}

        {/* Active interest tags */}
        {!filterOpen && interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-5">
            {interests.map((id) => {
              const cat = CATEGORIES.find((c) => c.id === id);
              return cat ? (
                <button
                  key={id}
                  onClick={() => handleInterestChange(interests.filter((i) => i !== id))}
                  className="badge bg-brand-green/15 text-brand-green hover:bg-red-500/20 hover:text-red-400 transition-colors cursor-pointer"
                >
                  {cat.icon} {cat.label} ×
                </button>
              ) : null;
            })}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="grid gap-3">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="card animate-pulse"
                style={{ animationDelay: `${i * 80}ms` }}
              >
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
                ? 'No upgrades in your selected sectors today'
                : 'No upgrades found today'
            }
            subMessage={
              interests.length > 0
                ? 'Try adjusting your sector filters or check back after market open.'
                : 'Analyst PT data is scraped at 5:30 AM PST on trading days.'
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
