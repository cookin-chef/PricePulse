/**
 * Raises cache — no database needed.
 *
 * Next.js `unstable_cache` writes to Vercel's persistent Data Cache,
 * which survives across serverless function invocations and deployments.
 * On any other host it falls back to in-process memory (still works,
 * just resets on cold starts).
 *
 * Flow:
 *  1. Vercel cron hits POST /api/scrape at 5:30 AM PST
 *  2. Scrape runs, result is stored in the cache under today's date key
 *  3. All subsequent GET /api/raises calls return the cached result instantly
 *  4. User "refresh" hits POST /api/scrape again — invalidates + re-fills
 */

import { unstable_cache, revalidateTag } from "next/cache";
import { scrapeRaises } from "./scraper";
import type { ScrapeResult } from "./scraper";

const CACHE_TAG = "pt-raises";

/**
 * Returns cached raises for a given date.
 * On cache miss (first call of the day) it runs the scraper automatically.
 */
export const getCachedRaises = unstable_cache(
  async (date: string): Promise<ScrapeResult> => {
    console.log(`[PricePulse] cache miss — scraping raises for ${date}`);
    return scrapeRaises(date);
  },
  [CACHE_TAG],
  {
    tags: [CACHE_TAG],
    revalidate: 86400, // 24 h ceiling; cron also force-invalidates at 5:30 AM
  }
);

/**
 * Clears the raises cache so the next call to getCachedRaises triggers a
 * fresh scrape. Called by the cron job and by the admin "Refresh" button.
 */
export function invalidateRaisesCache(): void {
  revalidateTag(CACHE_TAG);
}
