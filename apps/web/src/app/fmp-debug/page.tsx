'use client';

import { useState } from 'react';
import { normalizeFirmName } from '@pricepulse/shared';

interface FMPItem {
  symbol: string;
  publishedDate: string;
  analystCompany: string;
  analystName: string;
  priceTarget: number;
  newsTitle: string;
  newsURL: string;
}

export default function FMPDebugPage() {
  const [apiKey, setApiKey] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    total: number;
    onDate: FMPItem[];
    watched: FMPItem[];
    rawSample: FMPItem[];
    error?: string;
  } | null>(null);

  async function run() {
    if (!apiKey) return;
    setLoading(true);
    setResult(null);
    try {
      const url = `https://financialmodelingprep.com/api/v4/price-target-rss-feed?page=${page}&apikey=${apiKey}`;
      const res = await fetch(url);
      const data = await res.json();

      if (!Array.isArray(data)) {
        setResult({ total: 0, onDate: [], watched: [], rawSample: [], error: JSON.stringify(data) });
        return;
      }

      const items: FMPItem[] = data;
      const onDate = items.filter((i) => i.publishedDate?.slice(0, 10) === date);
      const watched = onDate.filter((i) => normalizeFirmName(i.analystCompany) !== null);

      setResult({
        total: items.length,
        onDate,
        watched,
        rawSample: items.slice(0, 5),
      });
    } catch (e) {
      setResult({ total: 0, onDate: [], watched: [], rawSample: [], error: String(e) });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 font-mono text-sm text-white">
      <h1 className="text-xl font-bold mb-6">FMP Direct Debug</h1>

      <div className="flex flex-wrap gap-3 mb-6">
        <input
          type="text"
          placeholder="FMP API Key"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          className="flex-1 min-w-[200px] bg-white/10 border border-white/20 rounded px-3 py-2 text-white placeholder-white/40 outline-none"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="bg-white/10 border border-white/20 rounded px-3 py-2 text-white outline-none"
        />
        <input
          type="number"
          min={0}
          max={19}
          value={page}
          onChange={(e) => setPage(Number(e.target.value))}
          className="w-20 bg-white/10 border border-white/20 rounded px-3 py-2 text-white outline-none"
          placeholder="page"
        />
        <button
          onClick={run}
          disabled={loading || !apiKey}
          className="bg-green-500 text-black font-bold px-4 py-2 rounded disabled:opacity-40"
        >
          {loading ? 'Fetching…' : 'Fetch'}
        </button>
      </div>

      {result && (
        <div className="space-y-6">
          {result.error && (
            <div className="bg-red-500/20 border border-red-500/40 rounded p-4 text-red-300">
              Error: {result.error}
            </div>
          )}

          <div className="bg-white/5 border border-white/10 rounded p-4">
            <p className="text-white/50 mb-1">Summary — page {page}</p>
            <p>Total items on page: <span className="text-green-400">{result.total}</span></p>
            <p>Items on <strong>{date}</strong>: <span className="text-green-400">{result.onDate.length}</span></p>
            <p>From watched firms: <span className="text-green-400">{result.watched.length}</span></p>
          </div>

          {result.watched.length > 0 && (
            <div>
              <p className="text-white/50 mb-2">Watched firm matches on {date}</p>
              <div className="space-y-2">
                {result.watched.map((i, idx) => (
                  <div key={idx} className="bg-green-500/10 border border-green-500/20 rounded p-3">
                    <p><span className="text-green-400 font-bold">{i.symbol}</span> — {i.analystCompany} → ${i.priceTarget}</p>
                    <p className="text-white/60 text-xs mt-1">{i.newsTitle}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.onDate.length > 0 && result.watched.length === 0 && (
            <div>
              <p className="text-white/50 mb-2">All items on {date} (no firm match)</p>
              <div className="space-y-2">
                {result.onDate.map((i, idx) => (
                  <div key={idx} className="bg-white/5 border border-white/10 rounded p-3">
                    <p><span className="text-yellow-400 font-bold">{i.symbol}</span> — {i.analystCompany} → ${i.priceTarget}</p>
                    <p className="text-white/60 text-xs mt-1">{i.newsTitle}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-white/50 mb-2">Raw sample (first 5 items, any date)</p>
            <pre className="bg-black/40 rounded p-4 overflow-auto text-xs text-white/70 whitespace-pre-wrap">
              {JSON.stringify(result.rawSample, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
