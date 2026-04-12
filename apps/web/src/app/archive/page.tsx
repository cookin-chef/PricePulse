import Link from "next/link";
import Image from "next/image";
import { getCachedRaises } from "@/lib/raises-cache";

export const dynamic = "force-dynamic";

// Build a list of the last 30 weekdays to show in the archive
function recentWeekdays(count = 30): string[] {
  const dates: string[] = [];
  const d = new Date();
  while (dates.length < count) {
    const day = d.getDay();
    if (day !== 0 && day !== 6) {
      dates.push(d.toISOString().split("T")[0]);
    }
    d.setDate(d.getDate() - 1);
  }
  return dates;
}

export default async function ArchivePage() {
  // Fetch raise counts for recent weekdays in parallel
  const days = recentWeekdays(20);
  const results = await Promise.all(
    days.map(async (date) => {
      try {
        const { raises } = await getCachedRaises(date);
        return { date, count: raises.length };
      } catch {
        return { date, count: 0 };
      }
    })
  );

  return (
    <div className="min-h-screen bg-navy-900">
      <nav className="border-b border-border/60 bg-navy-900/90 px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/">
            <Image src="/logo-horizontal.svg" alt="PricePulse" width={152} height={30} />
          </Link>
          <span className="text-slate-500 text-sm">Archive</span>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-6 py-12">
        <h1 className="text-2xl font-bold text-slate-100 mb-2">Digest Archive</h1>
        <p className="text-slate-400 text-sm mb-10">Browse past daily PT raises by date.</p>

        <div className="space-y-2">
          {results.map(({ date, count }) => {
            const d = new Date(date + "T00:00:00Z");
            const formatted = d.toLocaleDateString("en-US", {
              weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
            });

            return (
              <div
                key={date}
                className="flex items-center justify-between px-4 py-3 rounded-lg border border-border bg-navy-800/40 hover:border-border/80 transition-colors"
              >
                <p className="text-slate-300 text-sm font-medium">{formatted}</p>
                <div className="flex items-center gap-4">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                    count > 0
                      ? "text-green-400 bg-green-500/10 border-green-500/20"
                      : "text-slate-500 bg-navy-700 border-border"
                  }`}>
                    {count} raise{count !== 1 ? "s" : ""}
                  </span>
                  {count > 0 && (
                    <Link
                      href={`/archive/${date}`}
                      className="text-slate-500 text-xs hover:text-brand-green transition-colors"
                    >
                      View →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
