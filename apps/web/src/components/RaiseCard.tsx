import type { PTRaise } from '@pricepulse/shared';
import { CATEGORIES } from '@pricepulse/shared';

const BUCKET_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Sub $2B',
  2: '$2B–$5B',
  3: '$5B–$10B',
};

const BUCKET_COLORS: Record<1 | 2 | 3, string> = {
  1: 'bg-purple-500/20 text-purple-300',
  2: 'bg-blue-500/20 text-blue-300',
  3: 'bg-cyan-500/20 text-cyan-300',
};

function RatingBadge({ rating }: { rating: string | null }) {
  if (!rating) return null;
  const lower = rating.toLowerCase();
  const isBull =
    lower.includes('buy') || lower.includes('overweight') || lower.includes('outperform');
  const isBear =
    lower.includes('sell') || lower.includes('underweight') || lower.includes('underperform');
  const color = isBull
    ? 'bg-brand-green/20 text-brand-green'
    : isBear
    ? 'bg-red-500/20 text-red-400'
    : 'bg-white/10 text-white/60';

  return <span className={`badge ${color}`}>{rating}</span>;
}

export default function RaiseCard({ raise }: { raise: PTRaise }) {
  const pctUp = raise.pct_change != null && raise.pct_change > 0;
  const categoryIcons = raise.tags
    .map((id) => CATEGORIES.find((c) => c.id === id)?.icon)
    .filter(Boolean)
    .slice(0, 3);

  return (
    <article className="card animate-slide-up">
      {/* Header row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-lg text-brand-green font-mono">{raise.ticker}</span>
            <span className={`badge ${BUCKET_COLORS[raise.bucket]}`}>
              {BUCKET_LABELS[raise.bucket]}
            </span>
            <RatingBadge rating={raise.rating} />
          </div>
          <p className="text-white/70 text-sm mt-0.5 truncate">{raise.company_name}</p>
        </div>

        {/* PT change */}
        <div className="text-right shrink-0">
          <div className="text-2xl font-bold text-white">${raise.new_pt.toFixed(0)}</div>
          {raise.old_pt != null && (
            <div className="text-sm text-white/40 line-through">${raise.old_pt.toFixed(0)}</div>
          )}
          {raise.pct_change != null && (
            <div
              className={`text-sm font-semibold mt-0.5 ${pctUp ? 'text-brand-green' : 'text-red-400'}`}
            >
              {pctUp ? '+' : ''}
              {raise.pct_change.toFixed(1)}%
            </div>
          )}
        </div>
      </div>

      {/* Footer row */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-white/50 text-xs truncate">{raise.firm}</span>
          {categoryIcons.length > 0 && (
            <span className="text-sm" aria-hidden="true">
              {categoryIcons.join(' ')}
            </span>
          )}
        </div>
        <a
          href={raise.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-brand-green/70 hover:text-brand-green transition-colors shrink-0"
        >
          Source →
        </a>
      </div>
    </article>
  );
}
