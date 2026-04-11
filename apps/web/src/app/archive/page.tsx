import { supabaseAdmin } from "@/lib/supabase";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import type { DigestLog } from "@pricepulse/shared";

export const revalidate = 3600; // revalidate every hour

async function getDigestLogs(): Promise<DigestLog[]> {
  try {
    const { data } = await supabaseAdmin
      .from("digest_log")
      .select("*")
      .order("date", { ascending: false })
      .limit(60);
    return (data ?? []) as DigestLog[];
  } catch {
    return [];
  }
}

export default async function ArchivePage() {
  const logs = await getDigestLogs();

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
        <p className="text-slate-400 text-sm mb-10">
          Browse past daily digests by date.
        </p>

        {logs.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <p className="text-lg mb-2">No digests sent yet.</p>
            <p className="text-sm">Check back tomorrow after the 7 AM ET digest.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {logs.map((log) => {
              const date = new Date(log.date + "T00:00:00Z");
              const formattedDate = date.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
                timeZone: "UTC",
              });
              const shortDate = date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                timeZone: "UTC",
              });

              return (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-border bg-navy-800/40 hover:border-border/80 transition-colors group"
                >
                  <div>
                    <p className="font-medium text-slate-200 text-sm">{formattedDate}</p>
                    <p className="text-slate-500 text-xs mt-0.5">
                      {log.emails_sent} subscribers notified
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge
                      variant={log.total_raises > 0 ? "default" : "secondary"}
                      className="text-xs"
                    >
                      {log.total_raises} raise{log.total_raises !== 1 ? "s" : ""}
                    </Badge>
                    <Link
                      href={`/archive/${log.date}`}
                      className="text-slate-500 text-xs hover:text-green-500 transition-colors"
                    >
                      View →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
