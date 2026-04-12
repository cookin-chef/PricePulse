'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const path = usePathname();

  const links = [
    { href: '/', label: 'Feed' },
    { href: '/archive', label: 'Archive' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-brand-navy/95 backdrop-blur border-b border-white/10">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center">
          <Image
            src="/logo-horizontal.svg"
            alt="PricePulse"
            width={160}
            height={36}
            priority
          />
        </Link>

        <nav className="flex items-center gap-1">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                path === href
                  ? 'bg-brand-green/15 text-brand-green'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              {label}
            </Link>
          ))}
          <Link
            href="/admin"
            className="ml-2 px-3 py-1.5 rounded-lg text-xs text-white/30 hover:text-white/60 transition-colors"
          >
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
