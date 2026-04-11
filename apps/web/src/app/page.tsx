"use client";

import { useState, useEffect } from "react";
import { InterestsPicker } from "@/components/InterestsPicker";
import { RaisesFeed } from "@/components/RaisesFeed";
import { Navbar } from "@/components/Navbar";

const STORAGE_KEY = "pp_interests";

type AppState = "loading" | "picker" | "feed";

export default function HomePage() {
  const [state, setState] = useState<AppState>("loading");
  const [interests, setInterests] = useState<string[]>([]);

  // Read interests from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setInterests(parsed);
          setState("feed");
          return;
        }
      }
    } catch {
      // ignore parse errors
    }
    setState("picker");
  }, []);

  function handleInterestsComplete(selected: string[]) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
    } catch {
      // private mode etc — still works in-memory
    }
    setInterests(selected);
    setState("feed");
  }

  function handleEditInterests() {
    setState("picker");
  }

  // Loading state (tiny flicker prevention)
  if (state === "loading") {
    return (
      <div className="min-h-screen bg-navy-900 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-brand-green border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Interests picker (first visit or edit)
  if (state === "picker") {
    return (
      <InterestsPicker
        onComplete={handleInterestsComplete}
        initial={interests}
      />
    );
  }

  // Main feed
  return (
    <div className="min-h-screen bg-navy-900">
      <Navbar showEditInterests onEditInterests={handleEditInterests} />
      <RaisesFeed interests={interests} />
      <Footer />
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/40 py-6 px-6 mt-8">
      <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 opacity-70">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-horizontal.svg" alt="PricePulse" height={24} className="h-6" />
        </div>
        <div className="flex gap-5 text-slate-500 text-xs">
          <a href="/archive" className="hover:text-slate-300 transition-colors">Archive</a>
          <a href="/admin" className="hover:text-slate-300 transition-colors">Admin</a>
        </div>
        <span className="text-slate-700 text-xs">
          © {new Date().getFullYear()} PricePulse · Not financial advice
        </span>
      </div>
    </footer>
  );
}
