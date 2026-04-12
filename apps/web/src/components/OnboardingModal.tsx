'use client';

import { useState } from 'react';
import Image from 'next/image';
import InterestPicker from './InterestPicker';

interface Props {
  onComplete: (interests: string[]) => void;
}

export default function OnboardingModal({ onComplete }: Props) {
  const [selected, setSelected] = useState<string[]>([]);

  const handleSave = () => {
    onComplete(selected);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-brand-navy border border-white/15 rounded-2xl w-full max-w-xl shadow-2xl shadow-black/50 animate-slide-up overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-8 pb-6 text-center">
          <div className="flex justify-center mb-5">
            <Image src="/logo-full.svg" alt="PricePulse" width={160} height={72} priority />
          </div>
          <h1 className="text-2xl font-bold text-white">Welcome to PricePulse</h1>
          <p className="mt-2 text-white/60 text-sm leading-relaxed">
            Track analyst price target upgrades on small &amp; mid-cap stocks — filtered by
            the sectors you actually care about.
          </p>
        </div>

        {/* Category picker */}
        <div className="px-6 pb-4">
          <p className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-3">
            Pick your interests (or skip to see everything)
          </p>
          <InterestPicker selected={selected} onChange={setSelected} />
        </div>

        {/* Footer */}
        <div className="px-6 pt-4 pb-6 flex gap-3">
          <button onClick={handleSave} className="btn-primary flex-1">
            {selected.length === 0 ? 'Show all upgrades' : `Show my ${selected.length} sector${selected.length !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}
