import Image from 'next/image';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-white/10 mt-16 py-8">
      <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div style={{ opacity: 0.8 }}>
          <Image src="/logo-horizontal.svg" alt="PricePulse" width={140} height={32} />
        </div>
        <p className="text-white/30 text-sm">
          &copy; {year} PricePulse. Not financial advice.
        </p>
      </div>
    </footer>
  );
}
