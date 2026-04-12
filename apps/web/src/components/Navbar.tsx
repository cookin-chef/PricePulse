"use client";

import Image from "next/image";
import Link from "next/link";

interface NavbarProps {
  /** Show "Edit interests" link */
  showEditInterests?: boolean;
  onEditInterests?: () => void;
}

export function Navbar({ showEditInterests, onEditInterests }: NavbarProps) {
  return (
    <nav className="sticky top-0 z-40 border-b border-border/60 bg-navy-900/90 backdrop-blur-md px-6 py-3">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center">
          <Image
            src="/logo-horizontal.svg"
            alt="PricePulse"
            width={160}
            height={32}
            priority
          />
        </Link>

        <div className="flex items-center gap-4">
          <Link
            href="/archive"
            className="text-slate-400 text-sm hover:text-slate-200 transition-colors"
          >
            Archive
          </Link>
          {showEditInterests && onEditInterests && (
            <button
              onClick={onEditInterests}
              className="text-sm text-brand-green hover:text-green-400 transition-colors font-medium"
            >
              Edit interests
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
