'use client';

import { useState } from 'react';
import type { PTRaise } from '@pricepulse/shared';
import Navbar from '@/components/Navbar';
import RaiseCard from '@/components/RaiseCard';

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success?: boolean;
    count?: number;
    error?: string;
    raises?: PTRaise[];
  } | null>(null);

  const triggerScrape = async (clearCache = false) => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${password}`,
        },
        body: JSON.stringify({ date, clearCache }),
      });
      const data = await res.json();
      setResult(data);
    } catch (e) {
      setResult({ error: String(e) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-white mb-6">Admin Panel</h1>

        <div className="card space-y-4">
          <div>
            <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-1.5">
              Admin Password (optional)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="ADMIN_PASSWORD env var"
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-green/50"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-white/40 uppercase tracking-widest mb-1.5">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-brand-green/50"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => triggerScrape(false)}
              disabled={loading}
              className="btn-primary disabled:opacity-50"
            >
              {loading ? 'Scraping…' : 'Run Scraper'}
            </button>
            <button
              onClick={() => triggerScrape(true)}
              disabled={loading}
              className="btn-outline disabled:opacity-50"
            >
              Clear Cache + Re-scrape
            </button>
          </div>
        </div>

        {/* Result */}
        {result && (
          <div className="mt-6 space-y-4">
            <div
              className={`card ${result.error ? 'border-red-500/30' : 'border-brand-green/30'}`}
            >
              {result.error ? (
                <p className="text-red-400 font-mono text-sm">{result.error}</p>
              ) : (
                <p className="text-brand-green text-sm font-semibold">
                  Found {result.count ?? 0} qualifying PT raise{result.count !== 1 ? 's' : ''} for{' '}
                  {date}.
                </p>
              )}
            </div>

            {result.raises && result.raises.length > 0 && (
              <div className="grid gap-3">
                {result.raises.map((r) => (
                  <RaiseCard key={`${r.ticker}-${r.firm}`} raise={r} />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </>
  );
}
