import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'PricePulse — Analyst PT Upgrade Tracker',
  description:
    'Track analyst price target upgrades from top Wall Street firms on small & mid-cap stocks.',
  icons: { icon: '/favicon.ico' },
  openGraph: {
    title: 'PricePulse',
    description: 'Analyst price target upgrade tracker for small & mid-cap stocks.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-brand-navy text-white antialiased">
        {children}
      </body>
    </html>
  );
}
