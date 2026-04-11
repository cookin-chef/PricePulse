import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ConfirmedPage() {
  return (
    <div className="min-h-screen bg-navy-900 flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        {/* Animated check */}
        <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto mb-8">
          <svg
            className="w-10 h-10 text-green-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <span className="text-green-500 font-bold text-2xl block mb-2">PricePulse</span>

        <h1 className="text-2xl font-bold text-slate-100 mb-4">
          You&apos;re subscribed!
        </h1>

        <p className="text-slate-400 leading-relaxed mb-8">
          Look for a welcome email in your inbox shortly. Your first daily digest
          will arrive tomorrow morning at{" "}
          <span className="text-slate-200 font-medium">7:00 AM ET</span>, covering
          analyst price target raises from top-tier firms.
        </p>

        <div className="bg-navy-800 border border-border rounded-xl p-5 mb-8 text-left space-y-2">
          <p className="text-xs text-slate-500 uppercase tracking-wider font-medium mb-3">
            What to expect
          </p>
          {[
            "Daily digest at 7:00 AM ET on trading days",
            "Only confirmed price target RAISES (never cuts or reiterations)",
            "Organized by your selected market cap buckets",
            "From reputable firms that move the market",
          ].map((item) => (
            <div key={item} className="flex items-start gap-2 text-sm text-slate-400">
              <span className="text-green-500 mt-0.5 text-xs">✓</span>
              {item}
            </div>
          ))}
        </div>

        <Button asChild variant="outline" className="w-full">
          <Link href="/">Back to PricePulse</Link>
        </Button>
      </div>
    </div>
  );
}
