import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "PricePulse — Daily Analyst Price Target Raises",
  description:
    "Never miss an analyst upgrade again. Get a daily 7 AM digest of price target raises from top firms, organized by market cap.",
  keywords: [
    "analyst price targets",
    "stock upgrades",
    "equity research",
    "price target raises",
    "Wall Street alerts",
  ],
  openGraph: {
    title: "PricePulse — Daily Analyst Price Target Raises",
    description:
      "Never miss an analyst upgrade again. Daily digest of PT raises from top firms.",
    type: "website",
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
