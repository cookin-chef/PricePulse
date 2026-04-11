import { supabaseAdmin } from "@/lib/supabase";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { notFound } from "next/navigation";
import { BUCKET_LABELS } from "@pricepulse/shared";
import type { PTRaise } from "@pricepulse/shared";

export const revalidate = 3600;

async function getRaisesForDate(date: string): Promise<PTRaise[]> {
  const { data } = await supabaseAdmin
    .from("pt_raises")
    .select("*")
    .eq("date", date)
    .order("pct_change", { ascending: false });
  return (data ?? []) as PTRaise[];
}

function ratingVariant(rating: string): "buy" | "outperform" | "overweight" | "neutral" {
  const r = rating.toLowerCase();
  if (r.includes("buy")) return "buy";
  if (r.includes("outperform")) return "outperform";
  if (r.includes("overweight")) return "overweight";
  return "neutral";
}

export default async function ArchiveDatePage({
  params,
}: {
  params: { date: string };
}) {
  const { date } = params;

  // Validate date format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound();

  const raises = await getRaisesForDate(date);
  const formattedDate = new Date(date + "T00:00:00Z").toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

  const buckets: Record<1 | 2 | 3, PTRaise[]> = {
    1: raises.filter((r) => r.bucket === 1),
    2: raises.filter((r) => r.bucket === 2),
    3: raises.filter((r) => r.bucket === 3),
  };

  const BUCKET_BORDER: Record<number, string> = {
    1: "border-blue-500/30",
    2: "border-violet-500/30",
    3: "border-orange-500/30",
  };
  const BUCKET_BADGE: Record<number, "bucket1" | "bucket2" | "bucket3"> = {
    1: "bucket1",
    2: "bucket2",
    3: "bucket3",
  };

  return (
    <div className="min-h-screen bg-navy-900">
      <nav className="border-b border-border/60 bg-navy-900/90 px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <Link href="/">
            <Image src="/logo-horizontal.svg" alt="PricePulse" width={140} height={28} />
          </Link>
          <span className="text-slate-600 text-sm">/</span>
          <Link href="/archive" className="text-slate-400 text-sm hover:text-slate-200">Archive</Link>
          <span className="text-slate-600 text-sm">/</span>
          <span className="text-slate-300 text-sm">{date}</span>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="flex items-start justify-between mb-10">
          <div>
            <h1 className="text-2xl font-bold text-slate-100 mb-1">{formattedDate}</h1>
            <p className="text-slate-400 text-sm">{raises.length} price target raises</p>
          </div>
          <Badge variant="default">{raises.length} raises</Badge>
        </div>

        {raises.length === 0 ? (
          <p className="text-slate-500 text-center py-20">No raises recorded for this date.</p>
        ) : (
          <div className="space-y-8">
            {([1, 2, 3] as const).filter((b) => buckets[b].length > 0).map((bucket) => (
              <div key={bucket}>
                <div className={`flex items-center gap-3 mb-4 pl-4 border-l-2 ${BUCKET_BORDER[bucket]}`}>
                  <h2 className="text-slate-100 font-semibold">{BUCKET_LABELS[bucket]}</h2>
                  <Badge variant={BUCKET_BADGE[bucket]} className="text-xs">
                    {buckets[bucket].length} raises
                  </Badge>
                </div>

                <div className="rounded-xl border border-border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-navy-800 text-slate-500 text-xs uppercase tracking-wider">
                        <th className="text-left px-4 py-3 font-medium">Ticker</th>
                        <th className="text-left px-4 py-3 font-medium hidden sm:table-cell">Firm</th>
                        <th className="text-right px-4 py-3 font-medium">Old PT</th>
                        <th className="text-right px-4 py-3 font-medium">New PT</th>
                        <th className="text-right px-4 py-3 font-medium">Change</th>
                        <th className="text-center px-4 py-3 font-medium hidden md:table-cell">Rating</th>
                        <th className="text-right px-4 py-3 font-medium hidden lg:table-cell">Mkt Cap</th>
                      </tr>
                    </thead>
                    <tbody>
                      {buckets[bucket].map((r, i) => (
                        <tr
                          key={r.id}
                          className={`border-t border-border/50 ${i % 2 === 0 ? "" : "bg-navy-800/20"}`}
                        >
                          <td className="px-4 py-3">
                            <a
                              href={r.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-slate-100 hover:text-green-400 transition-colors"
                            >
                              {r.ticker}
                            </a>
                            <span className="block text-slate-500 text-xs mt-0.5">{r.company_name}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-400 text-xs hidden sm:table-cell">{r.firm}</td>
                          <td className="px-4 py-3 text-right text-slate-500">${r.old_pt}</td>
                          <td className="px-4 py-3 text-right text-green-400 font-semibold">${r.new_pt}</td>
                          <td className="px-4 py-3 text-right text-green-400 font-semibold">
                            +{r.pct_change.toFixed(1)}%
                          </td>
                          <td className="px-4 py-3 text-center hidden md:table-cell">
                            <Badge variant={ratingVariant(r.rating)} className="text-[10px]">
                              {r.rating}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right text-slate-500 text-xs hidden lg:table-cell">
                            ${r.market_cap_b.toFixed(1)}B
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
