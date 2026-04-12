import Image from 'next/image';
import Link from 'next/link';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-brand-navy/95 backdrop-blur border-b border-white/10">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center">
        <Link href="/">
          <Image src="/logo-horizontal.svg" alt="PricePulse" width={160} height={36} priority />
        </Link>
      </div>
    </header>
  );
}
