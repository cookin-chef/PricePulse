"use client";

import { useState } from "react";
import { INTEREST_CATEGORIES } from "@pricepulse/shared";
import type { InterestCategory } from "@pricepulse/shared";
import Image from "next/image";

interface InterestsPickerProps {
  onComplete: (interests: string[]) => void;
  initial?: string[];
}

function CategoryCard({
  cat,
  selected,
  onToggle,
}: {
  cat: InterestCategory;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className={`
        group relative flex flex-col items-start gap-3 p-4 rounded-xl border text-left
        transition-all duration-150 cursor-pointer select-none
        ${
          selected
            ? "border-brand-green bg-brand-green/8 shadow-[0_0_0_1px_rgba(34,197,94,0.3)]"
            : "border-border bg-navy-800/60 hover:border-slate-600 hover:bg-navy-800"
        }
      `}
    >
      {/* Selected check */}
      {selected && (
        <span className="absolute top-3 right-3 w-5 h-5 rounded-full bg-brand-green flex items-center justify-center">
          <svg className="w-3 h-3 text-navy-900" fill="none" viewBox="0 0 12 12" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2 6l3 3 5-5" />
          </svg>
        </span>
      )}

      {/* Icon */}
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center text-xl"
        style={{
          backgroundColor: `${cat.color}18`,
          border: `1px solid ${cat.color}30`,
        }}
      >
        {cat.emoji}
      </div>

      {/* Label */}
      <span
        className={`text-sm font-semibold leading-tight ${
          selected ? "text-slate-100" : "text-slate-300"
        }`}
      >
        {cat.label}
      </span>
    </button>
  );
}

export function InterestsPicker({ onComplete, initial = [] }: InterestsPickerProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set(initial));

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleContinue() {
    if (selected.size === 0) return;
    onComplete(Array.from(selected));
  }

  function selectAll() {
    setSelected(new Set(INTEREST_CATEGORIES.map((c) => c.id)));
  }

  const count = selected.size;

  return (
    <div className="min-h-screen bg-navy-900 flex flex-col">
      {/* Top bar */}
      <div className="px-6 pt-8 pb-0 flex items-center justify-between">
        <Image
          src="/logo-horizontal.svg"
          alt="PricePulse"
          width={160}
          height={32}
          priority
        />
      </div>

      {/* Content */}
      <div className="flex-1 max-w-2xl mx-auto w-full px-6 py-10">
        {/* Headline */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-50 leading-tight mb-3">
            What moves{" "}
            <span className="text-brand-green">your portfolio?</span>
          </h1>
          <p className="text-slate-400 text-base leading-relaxed">
            Select the sectors you want to track. We&apos;ll show you analyst
            price target raises that match your interests — no account needed.
          </p>
        </div>

        {/* Select all / count */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-slate-500">
            {count === 0
              ? "Select at least one category"
              : `${count} selected`}
          </span>
          <button
            onClick={selectAll}
            className="text-sm text-brand-green hover:text-green-400 transition-colors font-medium"
          >
            Select all
          </button>
        </div>

        {/* Category grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-10">
          {INTEREST_CATEGORIES.map((cat) => (
            <CategoryCard
              key={cat.id}
              cat={cat}
              selected={selected.has(cat.id)}
              onToggle={() => toggle(cat.id)}
            />
          ))}
        </div>

        {/* CTA */}
        <div className="sticky bottom-6">
          <button
            onClick={handleContinue}
            disabled={count === 0}
            className={`
              w-full py-4 rounded-xl font-bold text-base transition-all duration-150
              ${
                count > 0
                  ? "bg-brand-green text-navy-900 hover:bg-green-400 shadow-[0_0_24px_rgba(34,197,94,0.25)]"
                  : "bg-navy-800 text-slate-600 border border-border cursor-not-allowed"
              }
            `}
          >
            {count === 0
              ? "Pick at least one sector"
              : `Start tracking ${count} sector${count !== 1 ? "s" : ""} →`}
          </button>
          <p className="text-center text-slate-600 text-xs mt-3">
            No account, no email, no credit card. Ever.
          </p>
        </div>
      </div>
    </div>
  );
}
