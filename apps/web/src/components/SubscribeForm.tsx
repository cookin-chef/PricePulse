"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { BUCKET_LABELS } from "@pricepulse/shared";
import { useRouter } from "next/navigation";

const BUCKET_DESCRIPTIONS: Record<string, string> = {
  "1": "Sub $2B — Canaccord, Needham, H.C. Wainwright, B. Riley, Lake Street",
  "2": "$2B–$5B — Piper Sandler, Stifel, Raymond James, Oppenheimer, William Blair",
  "3": "$5B–$10B — Jefferies, TD Cowen, RBC Capital, Truist, Baird",
};

export function SubscribeForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [selectedBuckets, setSelectedBuckets] = useState<number[]>([1, 2, 3]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleBucket(bucket: number) {
    setSelectedBuckets((prev) =>
      prev.includes(bucket)
        ? prev.filter((b) => b !== bucket)
        : [...prev, bucket].sort()
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedBuckets.length === 0) {
      setError("Please select at least one market cap bucket.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, buckets_selected: selectedBuckets }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.message ?? "Something went wrong. Please try again.");
        return;
      }

      router.push("/confirmed");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Email */}
      <div className="space-y-2">
        <Label htmlFor="email" className="text-sm text-slate-300">
          Email address
        </Label>
        <Input
          id="email"
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 text-base"
        />
      </div>

      {/* Bucket selection */}
      <div className="space-y-3">
        <Label className="text-sm text-slate-300">Market cap buckets</Label>
        {([1, 2, 3] as const).map((bucket) => (
          <label
            key={bucket}
            className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
              selectedBuckets.includes(bucket)
                ? "border-green-500/40 bg-green-500/5"
                : "border-border hover:border-slate-600"
            }`}
          >
            <Checkbox
              checked={selectedBuckets.includes(bucket)}
              onCheckedChange={() => toggleBucket(bucket)}
              className="mt-0.5"
            />
            <div>
              <span className="text-sm font-medium text-slate-200 block">
                {BUCKET_LABELS[bucket]}
              </span>
              <span className="text-xs text-slate-500 mt-0.5 block">
                {BUCKET_DESCRIPTIONS[String(bucket)]}
              </span>
            </div>
          </label>
        ))}
      </div>

      {error && (
        <p className="text-red-400 text-sm">{error}</p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? "Subscribing…" : "Get daily PT raises →"}
      </Button>

      <p className="text-xs text-slate-500 text-center">
        Free forever. No spam. Unsubscribe anytime.
      </p>
    </form>
  );
}
