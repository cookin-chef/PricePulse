"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PTRaise, DigestLog } from "@pricepulse/shared";
import { BUCKET_LABELS } from "@pricepulse/shared";

type AdminState =
  | { status: "locked" }
  | { status: "unlocked"; password: string };

export default function AdminPage() {
  const [auth, setAuth] = useState<AdminState>({ status: "locked" });
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");

  const [raises, setRaises] = useState<PTRaise[]>([]);
  const [logs, setLogs] = useState<DigestLog[]>([]);
  const [subCount, setSubCount] = useState<number | null>(null);

  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [triggering, setTriggering] = useState(false);
  const [triggerResult, setTriggerResult] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    // Quick client-side unlock — server validates on every request
    setAuth({ status: "unlocked", password: passwordInput });
    setAuthError("");
  }

  async function fetchData(password: string) {
    try {
      const [raisesRes, logsRes] = await Promise.all([
        fetch(`/api/raises?date=${selectedDate}`),
        fetch(`/api/admin/stats`, {
          headers: { authorization: `Bearer ${password}` },
        }),
      ]);

      if (raisesRes.ok) {
        const data = await raisesRes.json();
        setRaises(data.raises ?? []);
      }

      if (logsRes.ok) {
        const data = await logsRes.json();
        setLogs(data.logs ?? []);
        setSubCount(data.subscriber_count ?? 0);
      }
    } catch {
      // non-critical
    }
  }

  useEffect(() => {
    if (auth.status === "unlocked") {
      fetchData(auth.password);
    }
  }, [auth, selectedDate]);

  async function trigger(action: "scrape" | "send" | "both") {
    if (auth.status !== "unlocked") return;
    setTriggering(true);
    setTriggerResult(null);

    try {
      const res = await fetch("/api/admin/trigger", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          authorization: `Bearer ${auth.password}`,
        },
        body: JSON.stringify({ action, date: selectedDate }),
      });

      if (res.status === 401) {
        setAuth({ status: "locked" });
        setAuthError("Invalid password.");
        return;
      }

      const data = await res.json();
      setTriggerResult(JSON.stringify(data, null, 2));
      await fetchData(auth.password);
    } catch (err) {
      setTriggerResult(`Error: ${err}`);
    } finally {
      setTriggering(false);
    }
  }

  if (auth.status === "locked") {
    return (
      <div className="min-h-screen bg-navy-900 flex items-center justify-center px-6">
        <div className="max-w-sm w-full">
          <h1 className="text-2xl font-bold text-slate-100 mb-2 text-center">Admin</h1>
          <p className="text-slate-400 text-sm text-center mb-8">PricePulse dashboard</p>

          <form onSubmit={handleLogin} className="space-y-4">
            <Input
              type="password"
              placeholder="Admin password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              autoFocus
            />
            {authError && <p className="text-red-400 text-sm">{authError}</p>}
            <Button type="submit" className="w-full">
              Sign in
            </Button>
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
      <nav className="border-b border-border/50 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <span className="text-green-500 font-bold text-lg">PricePulse Admin</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAuth({ status: "locked" })}
            className="text-slate-500"
          >
            Sign out
          </Button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        {/* Stats row */}
        <div className="grid sm:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-slate-400 font-medium uppercase tracking-wider">
                Active Subscribers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-slate-100">
                {subCount !== null ? subCount : "—"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-slate-400 font-medium uppercase tracking-wider">
                Today&apos;s Raises
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-slate-100">{raises.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-slate-400 font-medium uppercase tracking-wider">
                Last Digest
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-slate-100">
                {logs[0]?.emails_sent ?? "—"}
                {logs[0] && (
                  <span className="text-sm text-slate-500 font-normal ml-1">sent</span>
                )}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Manual trigger */}
        <Card>
          <CardHeader>
            <CardTitle className="text-slate-100">Manual Trigger</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-48"
              />
              <span className="text-slate-400 text-sm">Date</span>
            </div>
            <div className="flex gap-3 flex-wrap">
              <Button
                onClick={() => trigger("scrape")}
                disabled={triggering}
                variant="secondary"
              >
                {triggering ? "Running…" : "Run Scraper"}
              </Button>
              <Button
                onClick={() => trigger("send")}
                disabled={triggering}
                variant="secondary"
              >
                {triggering ? "Running…" : "Send Digest"}
              </Button>
              <Button
                onClick={() => trigger("both")}
                disabled={triggering}
              >
                {triggering ? "Running…" : "Scrape + Send"}
              </Button>
            </div>
            {triggerResult && (
              <pre className="bg-navy-950 border border-border rounded-lg p-4 text-xs text-slate-300 overflow-auto max-h-64 scrollbar-hide">
                {triggerResult}
              </pre>
            )}
          </CardContent>
        </Card>

        {/* Today's raises */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-slate-100">
                Raises for {selectedDate}
              </CardTitle>
              <Badge variant="default">{raises.length} total</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {raises.length === 0 ? (
              <p className="text-slate-500 text-sm py-4 text-center">
                No raises loaded. Run the scraper first.
              </p>
            ) : (
              <div className="space-y-6">
                {([1, 2, 3] as const).filter((b) => buckets[b].length > 0).map((bucket) => (
                  <div key={bucket}>
                    <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-3">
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
                            <th className="text-right px-3 py-2">Chg %</th>
                            <th className="text-right px-3 py-2">Mkt Cap</th>
                          </tr>
                        </thead>
                        <tbody>
                          {buckets[bucket].map((r) => (
                            <tr key={r.id} className="border-t border-border/50">
                              <td className="px-3 py-2 font-bold text-slate-100">{r.ticker}</td>
                              <td className="px-3 py-2 text-slate-400">{r.firm}</td>
                              <td className="px-3 py-2 text-right text-slate-500">${r.old_pt}</td>
                              <td className="px-3 py-2 text-right text-green-400 font-medium">${r.new_pt}</td>
                              <td className="px-3 py-2 text-right text-green-400">+{r.pct_change.toFixed(1)}%</td>
                              <td className="px-3 py-2 text-right text-slate-500">${r.market_cap_b.toFixed(1)}B</td>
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

        {/* Digest logs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-slate-100">Recent Digest Log</CardTitle>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <p className="text-slate-500 text-sm py-4 text-center">No digests sent yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-slate-500 text-xs uppercase tracking-wider">
                    <th className="text-left pb-3">Date</th>
                    <th className="text-right pb-3">Raises</th>
                    <th className="text-right pb-3">Emails Sent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 text-slate-300">{log.date}</td>
                      <td className="py-2.5 text-right text-slate-400">{log.total_raises}</td>
                      <td className="py-2.5 text-right text-green-400 font-medium">{log.emails_sent}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
