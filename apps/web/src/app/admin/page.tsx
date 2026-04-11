"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BUCKET_LABELS } from "@pricepulse/shared";
import type { PTRaise } from "@pricepulse/shared";
import Image from "next/image";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState("");

  const [raises, setRaises] = useState<PTRaise[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [loading, setLoading] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);

  const fetchRaises = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/raises?date=${date}`);
      const data = await res.json();
      setRaises(data.raises ?? []);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    if (authed) fetchRaises();
  }, [authed, fetchRaises]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    // Validate password server-side on first scrape action;
    // for now just optimistically unlock (server will 401 on bad pw)
    setAuthed(true);
    setAuthError("");
  }

  async function runScraper() {
    setScraping(true);
    setLastResult(null);
    try {
      const res = await fetch(`/api/scrape?date=${date}`, {
        method: "POST",
        headers: { authorization: `Bearer ${password}` },
      });
      if (res.status === 401) {
        setAuthed(false);
        setAuthError("Wrong password.");
        return;
      }
      const data = await res.json();
      setLastResult(
        data.success
          ? `✓ Scraped ${data.count} raises for ${data.date}`
          : `✗ ${data.errors?.join(", ") ?? "Unknown error"}`
      );
      await fetchRaises();
    } finally {
      setScraping(false);
    }
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-navy-900 flex items-center justify-center px-6">
        <div className="max-w-sm w-full">
          <div className="mb-8 flex justify-center">
            <Image src="/logo-full.svg" alt="PricePulse" width={100} height={120} />
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              type="password"
              placeholder="Admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            {authError && <p className="text-red-400 text-sm">{authError}</p>}
            <Button type="submit" className="w-full">Enter admin</Button>
          </form>
        </div>
      </div>
    );
  }

  const buckets: Record<1 | 2 | 3, PTRaise[]> = {
    1: raises.filter((r) => r.bucket === 1),
    2: raises.filter((r) => r.bucket === 2),
    3: raises.filter((r) => r.bucket === 3),
  };

  return (
    <div className="min-h-screen bg-navy-900">
      <nav className="border-b border-border/60 px-6 py-3 flex items-center justify-between">
        <Image src="/logo-horizontal.svg" alt="PricePulse" width={152} height={30} />
        <Button variant="ghost" size="sm" onClick={() => setAuthed(false)} className="text-slate-500">
          Sign out
        </Button>
      </nav>

      <div className="max-w-4xl mx-auto px-6 py-10 space-y-6">
        {/* Scraper control */}
        <Card>
          <CardHeader>
            <CardTitle className="text-slate-100">Scraper</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 flex-wrap">
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-44"
              />
              <Button onClick={runScraper} disabled={scraping}>
                {scraping ? "Scraping…" : "Run scraper"}
              </Button>
              <Button variant="secondary" onClick={fetchRaises} disabled={loading}>
                Refresh view
              </Button>
            </div>

            {lastResult && (
              <p className={`text-sm ${lastResult.startsWith("✓") ? "text-green-400" : "text-red-400"}`}>
                {lastResult}
              </p>
            )}

            <p className="text-slate-600 text-xs">
              Cron auto-runs at 5:30 AM PST (Mon–Fri). Use this to trigger manually or backfill a date.
            </p>
          </CardContent>
        </Card>

        {/* Today's raises */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-slate-100">Raises for {date}</CardTitle>
              <Badge variant="default">{raises.length} total</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-slate-500 text-sm py-6 text-center">Loading…</p>
            ) : raises.length === 0 ? (
              <p className="text-slate-500 text-sm py-6 text-center">
                No raises yet. Run the scraper first.
              </p>
            ) : (
              <div className="space-y-6">
                {([1, 2, 3] as const).filter((b) => buckets[b].length > 0).map((bucket) => (
                  <div key={bucket}>
                    <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">
                      {BUCKET_LABELS[bucket]} ({buckets[bucket].length})
                    </p>
                    <div className="rounded-lg border border-border overflow-hidden">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-navy-800 text-slate-500">
                            <th className="text-left px-3 py-2">Ticker</th>
                            <th className="text-left px-3 py-2">Firm</th>
                            <th className="text-right px-3 py-2">Old PT</th>
                            <th className="text-right px-3 py-2">New PT</th>
                            <th className="text-right px-3 py-2">Chg%</th>
                            <th className="text-left px-3 py-2">Tags</th>
                          </tr>
                        </thead>
                        <tbody>
                          {buckets[bucket].map((r) => (
                            <tr key={`${r.ticker}-${r.firm}`} className="border-t border-border/50">
                              <td className="px-3 py-2 font-bold text-slate-100">{r.ticker}</td>
                              <td className="px-3 py-2 text-slate-400">{r.firm}</td>
                              <td className="px-3 py-2 text-right text-slate-500">${r.old_pt}</td>
                              <td className="px-3 py-2 text-right text-green-400 font-medium">${r.new_pt}</td>
                              <td className="px-3 py-2 text-right text-green-400">+{r.pct_change.toFixed(1)}%</td>
                              <td className="px-3 py-2 text-slate-500">{(r.tags ?? []).join(", ") || "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
