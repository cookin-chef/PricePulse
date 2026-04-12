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
  [key: string]: unknown;
}

const ENDPOINTS = [
  { label: 'stable/price-target-latest-news', url: (key: string, page: number) => `https://financialmodelingprep.com/stable/price-target-latest-news?page=${page}&apikey=${key}` },
  { label: 'v4/price-target-latest-news', url: (key: string, page: number) => `https://financialmodelingprep.com/api/v4/price-target-latest-news?page=${page}&apikey=${key}` },
  { label: 'stable/price-target-summary', url: (key: string, page: number) => `https://financialmodelingprep.com/stable/price-target-summary?page=${page}&apikey=${key}` },
  { label: 'v4/price-target-rss-feed (legacy)', url: (key: string, page: number) => `https://financialmodelingprep.com/api/v4/price-target-rss-feed?page=${page}&apikey=${key}` },
];

export default function FMPDebugPage() {
  const [apiKey, setApiKey] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));
  const [page, setPage] = useState(0);
  const [selectedEndpoint, setSelectedEndpoint] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    endpoint: string;
    total: number;
    inRange: FMPItem[];
    watched: FMPItem[];
    rawSample: FMPItem[];
    allDates: string[];
    error?: string;
    rawError?: string;
  } | null>(null);

  async function run() {
    if (!apiKey) return;
    setLoading(true);
    setResult(null);
    const ep = ENDPOINTS[selectedEndpoint];
    try {
      const url = ep.url(apiKey, page);
      const res = await fetch(url);
      const text = await res.text();
      let data: unknown;
      try { data = JSON.parse(text); } catch { data = text; }

      if (!Array.isArray(data)) {
        setResult({
          endpoint: ep.label,
          total: 0, inRange: [], watched: [], rawSample: [], allDates: [],
          error: typeof data === 'string' ? data : JSON.stringify(data),
          rawError: text.slice(0, 500),
        });
        return;
      }

      const items: FMPItem[] = data as FMPItem[];
      const inRange = items.filter((i) => {
        const d = i.publishedDate?.slice(0, 10) ?? '';
        return d >= startDate && d <= endDate;
      });
      const watched = inRange.filter((i) => normalizeFirmName(i.analystCompany) !== null);
      const allDates = Array.from(new Set(items.map((i) => i.publishedDate?.slice(0, 10)).filter(Boolean))).sort().reverse();

      setResult({ endpoint: ep.label, total: items.length, inRange, watched, rawSample: items.slice(0, 3), allDates });
    } catch (e) {
      setResult({ endpoint: ep.label, total: 0, inRange: [], watched: [], rawSample: [], allDates: [], error: String(e) });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 font-mono text-sm text-white">
      <h1 className="text-xl font-bold mb-6">FMP Direct Debug</h1>

      {/* Controls */}
      <div className="space-y-3 mb-6">
        <div className="flex gap-3 flex-wrap">
          <input
            type="text"
            placeholder="FMP API Key"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="flex-1 min-w-[220px] bg-white/10 border border-white/20 rounded px-3 py-2 text-white placeholder-white/40 outline-none"
          />
          <input type="number" min={0} max={50} value={page} onChange={(e) => setPage(Number(e.target.value))}
            className="w-20 bg-white/10 border border-white/20 rounded px-3 py-2 text-white outline-none" placeholder="page" />
        </div>
        <div className="flex gap-3 flex-wrap items-center">
          <span className="text-white/50">Date range:</span>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
            className="bg-white/10 border border-white/20 rounded px-3 py-2 text-white outline-none" />
          <span className="text-white/50">→</span>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
            className="bg-white/10 border border-white/20 rounded px-3 py-2 text-white outline-none" />
        </div>
        <div className="flex gap-3 flex-wrap items-center">
          <span className="text-white/50">Endpoint:</span>
          <select value={selectedEndpoint} onChange={(e) => setSelectedEndpoint(Number(e.target.value))}
            className="bg-white/10 border border-white/20 rounded px-3 py-2 text-white outline-none">
            {ENDPOINTS.map((ep, i) => <option key={i} value={i}>{ep.label}</option>)}
          </select>
          <button onClick={run} disabled={loading || !apiKey}
            className="bg-green-500 text-black font-bold px-4 py-2 rounded disabled:opacity-40">
            {loading ? 'Fetching…' : 'Fetch'}
          </button>
        </div>
      </div>

      {result && (
        <div className="space-y-5">
          <div className="text-white/40 text-xs">Endpoint: {result.endpoint}</div>

          {result.error && (
            <div className="bg-red-500/20 border border-red-500/40 rounded p-4 text-red-300 break-words">
              Error: {result.error}
            </div>
          )}

          <div className="bg-white/5 border border-white/10 rounded p-4 space-y-1">
            <p className="text-white/50 mb-2">Summary — page {page}</p>
            <p>Total items: <span className="text-green-400">{result.total}</span></p>
            <p>In range ({startDate} → {endDate}): <span className="text-green-400">{result.inRange.length}</span></p>
            <p>From watched firms: <span className="text-green-400">{result.watched.length}</span></p>
            {result.allDates.length > 0 && (
              <p className="text-white/50 text-xs mt-2">Dates on this page: {result.allDates.join(', ')}</p>
            )}
          </div>

          {result.watched.length > 0 && (
            <div>
              <p className="text-white/50 mb-2">Watched firm matches</p>
              <div className="space-y-2">
                {result.watched.map((i, idx) => (
                  <div key={idx} className="bg-green-500/10 border border-green-500/20 rounded p-3">
                    <p><span className="text-green-400 font-bold">{i.symbol}</span> · {i.analystCompany} · ${i.priceTarget} · {i.publishedDate?.slice(0, 10)}</p>
                    <p className="text-white/60 text-xs mt-1">{i.newsTitle}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.inRange.length > 0 && result.watched.length === 0 && (
            <div>
              <p className="text-yellow-400 mb-2">Items in range but no firm match — check firm names below</p>
              <div className="space-y-2">
                {result.inRange.map((i, idx) => (
                  <div key={idx} className="bg-white/5 border border-white/10 rounded p-3">
                    <p><span className="text-yellow-400 font-bold">{i.symbol}</span> · <span className="text-orange-300">{i.analystCompany}</span> · ${i.priceTarget} · {i.publishedDate?.slice(0, 10)}</p>
                    <p className="text-white/60 text-xs mt-1">{i.newsTitle}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-white/50 mb-2">Raw sample (first 3 items)</p>
            <pre className="bg-black/40 rounded p-4 overflow-auto text-xs text-white/70 whitespace-pre-wrap">
              {JSON.stringify(result.rawSample, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
