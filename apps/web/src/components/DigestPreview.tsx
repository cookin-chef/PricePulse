import { Badge } from "@/components/ui/badge";
import { BUCKET_LABELS } from "@pricepulse/shared";

const MOCK_RAISES = {
  1: [
    { ticker: "ACDC", company_name: "ProFrac Holding", firm: "Needham", old_pt: 8, new_pt: 12, pct_change: 50, rating: "Buy", market_cap_b: 0.9 },
    { ticker: "FRSH", company_name: "Freshworks", firm: "Canaccord Genuity", old_pt: 14, new_pt: 18, pct_change: 28.6, rating: "Buy", market_cap_b: 1.4 },
  ],
  2: [
    { ticker: "AGIO", company_name: "Agios Pharma", firm: "Piper Sandler", old_pt: 44, new_pt: 58, pct_change: 31.8, rating: "Overweight", market_cap_b: 2.8 },
    { ticker: "BLKB", company_name: "Blackbaud", firm: "Stifel", old_pt: 72, new_pt: 88, pct_change: 22.2, rating: "Buy", market_cap_b: 3.6 },
    { ticker: "IOVA", company_name: "Iovance Biotherap.", firm: "Raymond James", old_pt: 18, new_pt: 24, pct_change: 33.3, rating: "Outperform", market_cap_b: 4.1 },
  ],
  3: [
    { ticker: "COTY", company_name: "Coty Inc.", firm: "Jefferies", old_pt: 9, new_pt: 12, pct_change: 33.3, rating: "Buy", market_cap_b: 6.2 },
    { ticker: "NET", company_name: "Cloudflare", firm: "Baird", old_pt: 95, new_pt: 115, pct_change: 21.1, rating: "Outperform", market_cap_b: 8.7 },
  ],
} as const;

function ratingVariant(rating: string) {
  const r = rating.toLowerCase();
  if (r.includes("buy")) return "buy" as const;
  if (r.includes("outperform")) return "outperform" as const;
  if (r.includes("overweight")) return "overweight" as const;
  return "neutral" as const;
}

const BUCKET_ACCENT: Record<number, string> = {
  1: "border-blue-500/30",
  2: "border-violet-500/30",
  3: "border-orange-500/30",
};

const BUCKET_BADGE_VARIANT = {
  1: "bucket1" as const,
  2: "bucket2" as const,
  3: "bucket3" as const,
};

export function DigestPreview() {
  return (
    <div className="rounded-xl border border-border bg-navy-800/50 overflow-hidden">
      {/* Header bar */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-navy-900/80">
        <div className="flex items-center gap-2">
          <span className="text-green-500 font-bold text-sm">PricePulse</span>
          <span className="text-slate-500 text-xs">Sample Digest Preview</span>
        </div>
        <Badge variant="default" className="text-xs">7 PT Raises</Badge>
      </div>

      {/* Buckets */}
      <div className="p-4 space-y-6">
        {([1, 2, 3] as const).map((bucket) => (
          <div key={bucket}>
            <div className={`flex items-center gap-2 mb-3 pl-3 border-l-2 ${BUCKET_ACCENT[bucket]}`}>
              <span className="text-sm font-semibold text-slate-200">
                {BUCKET_LABELS[bucket]}
              </span>
              <Badge variant={BUCKET_BADGE_VARIANT[bucket]} className="text-[10px]">
                {MOCK_RAISES[bucket].length} raises
              </Badge>
            </div>

            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-navy-900/60 text-slate-500 uppercase tracking-wider">
                    <th className="text-left px-3 py-2 font-medium">Ticker</th>
                    <th className="text-left px-3 py-2 font-medium hidden sm:table-cell">Firm</th>
                    <th className="text-right px-3 py-2 font-medium">PT</th>
                    <th className="text-right px-3 py-2 font-medium">Chg</th>
                    <th className="text-center px-3 py-2 font-medium hidden md:table-cell">Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {MOCK_RAISES[bucket].map((r, i) => (
                    <tr
                      key={r.ticker}
                      className={`border-t border-border/50 ${i % 2 === 0 ? "bg-transparent" : "bg-navy-900/20"}`}
                    >
                      <td className="px-3 py-2.5">
                        <span className="font-bold text-slate-100">{r.ticker}</span>
                        <span className="block text-slate-500 text-[10px] mt-0.5 truncate max-w-[100px]">
                          {r.company_name}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-400 hidden sm:table-cell">{r.firm}</td>
                      <td className="px-3 py-2.5 text-right">
                        <span className="text-slate-500 line-through text-[10px]">${r.old_pt}</span>
                        <span className="text-green-400 font-semibold ml-1">${r.new_pt}</span>
                      </td>
                      <td className="px-3 py-2.5 text-right text-green-400 font-semibold">
                        +{r.pct_change.toFixed(1)}%
                      </td>
                      <td className="px-3 py-2.5 text-center hidden md:table-cell">
                        <Badge variant={ratingVariant(r.rating)} className="text-[10px] py-0">
                          {r.rating}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      <div className="px-5 py-3 border-t border-border bg-navy-900/40 flex justify-between items-center">
        <span className="text-slate-600 text-[10px]">Sample data for illustration</span>
        <span className="text-green-500/60 text-[10px] font-medium">Delivered 7:00 AM ET daily</span>
      </div>
    </div>
  );
}
