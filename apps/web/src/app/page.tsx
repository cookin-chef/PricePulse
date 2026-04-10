import { SubscribeForm } from "@/components/SubscribeForm";
import { DigestPreview } from "@/components/DigestPreview";
import { Badge } from "@/components/ui/badge";
import { BUCKET_LABELS, BUCKET_FIRMS } from "@pricepulse/shared";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "We scrape top analyst notes daily",
    description:
      "Every morning at 6:30 AM ET, our system collects price target raises from a curated list of reputable Wall Street firms.",
  },
  {
    step: "02",
    title: "Filtered by market cap bucket",
    description:
      "Raises are organized into three market cap tiers so you only see what's relevant to your investment focus.",
  },
  {
    step: "03",
    title: "Delivered to your inbox at 7 AM",
    description:
      "A clean, data-dense digest lands in your inbox before the market opens — ready to act on.",
  },
];

const BUCKET_COLORS: Record<number, { border: string; badge: "bucket1" | "bucket2" | "bucket3" }> = {
  1: { border: "border-blue-500/30", badge: "bucket1" },
  2: { border: "border-violet-500/30", badge: "bucket2" },
  3: { border: "border-orange-500/30", badge: "bucket3" },
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-navy-900">
      {/* Nav */}
      <nav className="border-b border-border/50 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <span className="text-green-500 font-bold text-xl tracking-tight">
            PricePulse
          </span>
          <a
            href="/archive"
            className="text-slate-400 text-sm hover:text-slate-200 transition-colors"
          >
            Archive
          </a>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-16">
        <div className="grid lg:grid-cols-2 gap-16 items-start">
          {/* Left: Copy + Form */}
          <div>
            <Badge variant="default" className="mb-6 text-xs">
              Daily at 7:00 AM ET
            </Badge>

            <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-50 leading-tight mb-6">
              Never miss an{" "}
              <span className="text-gradient">analyst upgrade</span>{" "}
              again.
            </h1>

            <p className="text-lg text-slate-400 leading-relaxed mb-8">
              PricePulse monitors analyst price target raises from top Wall
              Street firms and delivers a curated morning digest — organized by
              market cap — before the market opens.
            </p>

            <div className="bg-navy-800 border border-border rounded-xl p-6 mb-8">
              <p className="text-sm font-medium text-slate-300 mb-5">
                Subscribe for free
              </p>
              <SubscribeForm />
            </div>

            {/* Social proof placeholder */}
            <p className="text-slate-500 text-sm">
              Trusted by equity investors who want an edge before the bell.
            </p>
          </div>

          {/* Right: Preview */}
          <div className="lg:sticky lg:top-8">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-3 font-medium">
              Sample digest
            </p>
            <DigestPreview />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-border/50 py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-100 mb-12 text-center">
            How it works
          </h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="relative">
                <span className="text-5xl font-black text-navy-800 absolute -top-2 -left-1 select-none">
                  {item.step}
                </span>
                <div className="pt-8">
                  <h3 className="text-slate-100 font-semibold mb-2">
                    {item.title}
                  </h3>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bucket & Firm grid */}
      <section className="border-t border-border/50 py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-100 mb-3 text-center">
            Curated firm watchlist
          </h2>
          <p className="text-slate-400 text-center mb-12 text-sm">
            Only raises from reputable firms that move the needle for each cap tier.
          </p>

          <div className="grid sm:grid-cols-3 gap-6">
            {([1, 2, 3] as const).map((bucket) => {
              const { border, badge } = BUCKET_COLORS[bucket];
              return (
                <div
                  key={bucket}
                  className={`rounded-xl border ${border} bg-navy-800/40 p-5`}
                >
                  <Badge variant={badge} className="mb-4 text-xs">
                    {BUCKET_LABELS[bucket]}
                  </Badge>
                  <ul className="space-y-1.5">
                    {BUCKET_FIRMS[bucket].map((firm) => (
                      <li key={firm} className="text-slate-400 text-sm flex items-center gap-2">
                        <span className="text-green-500/50 text-[10px]">▸</span>
                        {firm}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8 px-6">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-green-500 font-bold">PricePulse</span>
          <div className="flex gap-6 text-slate-500 text-sm">
            <a href="/archive" className="hover:text-slate-300 transition-colors">Archive</a>
            <a href="/admin" className="hover:text-slate-300 transition-colors">Admin</a>
          </div>
          <span className="text-slate-600 text-xs">
            © {new Date().getFullYear()} PricePulse. Not financial advice.
          </span>
        </div>
      </footer>
    </div>
  );
}
