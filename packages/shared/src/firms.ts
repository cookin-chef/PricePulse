export interface FirmConfig {
  name: string;
  bucket: 1 | 2 | 3;
  aliases: string[];
}

export const FIRMS: FirmConfig[] = [
  // Bucket 1 — analysts covering sub-$2B market cap stocks
  { name: 'Canaccord Genuity', bucket: 1, aliases: ['Canaccord'] },
  { name: 'H.C. Wainwright', bucket: 1, aliases: ['HC Wainwright', 'Wainwright'] },
  { name: 'Needham', bucket: 1, aliases: ['Needham & Company', 'Needham & Co'] },
  { name: 'B. Riley', bucket: 1, aliases: ['B. Riley Securities', 'B Riley', 'BRiley'] },
  { name: 'Lake Street Capital', bucket: 1, aliases: ['Lake Street'] },
  // Bucket 2 — analysts covering $2B–$5B market cap stocks
  { name: 'Piper Sandler', bucket: 2, aliases: ['Piper'] },
  { name: 'Stifel', bucket: 2, aliases: ['Stifel Financial', 'Stifel Nicolaus'] },
  { name: 'Raymond James', bucket: 2, aliases: ['Raymond James Financial'] },
  { name: 'Oppenheimer', bucket: 2, aliases: ['Oppenheimer & Co'] },
  { name: 'William Blair', bucket: 2, aliases: [] },
  // Bucket 3 — analysts covering $5B–$10B market cap stocks
  { name: 'Jefferies', bucket: 3, aliases: ['Jefferies Financial', 'Jefferies Group'] },
  { name: 'TD Cowen', bucket: 3, aliases: ['Cowen', 'TD Cowen & Co'] },
  { name: 'RBC Capital', bucket: 3, aliases: ['RBC Capital Markets', 'Royal Bank of Canada Capital'] },
  { name: 'Truist Securities', bucket: 3, aliases: ['Truist', 'BB&T Capital Markets'] },
  { name: 'Baird', bucket: 3, aliases: ['Robert W. Baird', 'Baird & Co'] },
];

export const BUCKET_FIRMS: Record<1 | 2 | 3, string[]> = {
  1: FIRMS.filter((f) => f.bucket === 1).map((f) => f.name),
  2: FIRMS.filter((f) => f.bucket === 2).map((f) => f.name),
  3: FIRMS.filter((f) => f.bucket === 3).map((f) => f.name),
};

/** Match a raw firm string from scraped text to a FirmConfig entry. */
export function normalizeFirmName(firmStr: string): FirmConfig | null {
  const lower = firmStr.toLowerCase().trim();
  return (
    FIRMS.find(
      (f) =>
        lower.includes(f.name.toLowerCase()) ||
        f.aliases.some((a) => lower.includes(a.toLowerCase())),
    ) ?? null
  );
}
