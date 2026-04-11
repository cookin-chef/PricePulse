import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "PricePulse — Analyst Price Target Raises",
  description:
    "Track analyst price target raises filtered by your interests. AI, biotech, clean energy, semiconductors and more — no account needed.",
  keywords: [
    "analyst price targets",
    "stock upgrades",
    "equity research",
    "price target raises",
    "Wall Street alerts",
    "AI stocks",
    "biotech raises",
  ],
  icons: {
    icon: "/logo-icon.svg",
    apple: "/logo-icon.svg",
  },
  openGraph: {
    title: "PricePulse — Analyst Price Target Raises",
    description:
      "Track analyst PT raises by interest sector. No account, no email, no noise.",
    type: "website",
    images: ["/logo-full.svg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans bg-navy-900 min-h-screen`}>
        {children}
      </body>
    </html>
  );
}
