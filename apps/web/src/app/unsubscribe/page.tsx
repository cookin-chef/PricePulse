import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function UnsubscribePage({
  searchParams,
}: {
  searchParams: { status?: string; token?: string };
}) {
  const isSuccess = searchParams.status === "success";

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-navy-900 flex items-center justify-center px-6">
        <div className="max-w-md w-full text-center">
          <div className="w-16 h-16 rounded-full bg-slate-800 border border-border flex items-center justify-center mx-auto mb-8">
            <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h1 className="text-xl font-bold text-slate-100 mb-3">
            You&apos;ve been unsubscribed
          </h1>
          <p className="text-slate-400 mb-8">
            You won&apos;t receive any more PricePulse digest emails. Sorry to see
            you go — you can always re-subscribe below.
          </p>

          <Button asChild className="w-full mb-3">
            <Link href="/">Re-subscribe</Link>
          </Button>
          <Button asChild variant="ghost" className="w-full text-slate-500">
            <Link href="/">Return home</Link>
          </Button>
        </div>
      </div>
    );
  }

  // Token-based one-click unsubscribe (redirect from /api/unsubscribe)
  const token = searchParams.token;

  return (
    <div className="min-h-screen bg-navy-900 flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        <span className="text-green-500 font-bold text-xl block mb-8">PricePulse</span>

        <h1 className="text-xl font-bold text-slate-100 mb-4">
          Unsubscribe from PricePulse
        </h1>
        <p className="text-slate-400 mb-8">
          Click below to stop receiving daily digest emails.
        </p>

        {token ? (
          <Button asChild size="lg" variant="destructive" className="w-full mb-3">
            <a href={`/api/unsubscribe?token=${token}`}>Confirm unsubscribe</a>
          </Button>
        ) : (
          <p className="text-slate-500 text-sm">
            No unsubscribe token found. Please use the link from your email.
          </p>
        )}

        <Button asChild variant="ghost" className="w-full text-slate-500">
          <Link href="/">Keep my subscription</Link>
        </Button>
      </div>
    </div>
  );
}
