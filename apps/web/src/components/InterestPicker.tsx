'use client';

import { CATEGORIES } from '@pricepulse/shared';

interface Props {
  selected: string[];
  onChange: (ids: string[]) => void;
}

export default function InterestPicker({ selected, onChange }: Props) {
  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {CATEGORIES.map((cat) => {
        const active = selected.includes(cat.id);
        return (
          <button
            key={cat.id}
            onClick={() => toggle(cat.id)}
            className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium transition-all text-left ${
              active
                ? 'bg-brand-green/15 border-brand-green/50 text-brand-green'
                : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:border-white/20'
            }`}
          >
            <span className="text-base">{cat.icon}</span>
            <span className="truncate">{cat.label}</span>
          </button>
        );
      })}
    </div>
  );
}
