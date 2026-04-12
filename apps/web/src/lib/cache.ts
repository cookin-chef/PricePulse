import type { PTRaise } from '@pricepulse/shared';

interface ServerCacheEntry {
  raises: PTRaise[];
  expires: number;
}

// Module-level in-memory cache — persists across requests in the same process.
const raiseCache = new Map<string, ServerCacheEntry>();
const TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export function getCachedRaises(date: string): PTRaise[] | null {
  const entry = raiseCache.get(date);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    raiseCache.delete(date);
    return null;
  }
  return entry.raises;
}

export function setCachedRaises(date: string, raises: PTRaise[]): void {
  raiseCache.set(date, { raises, expires: Date.now() + TTL_MS });
}

export function getCacheStats(): { keys: string[]; sizes: Record<string, number> } {
  const keys = Array.from(raiseCache.keys());
  const sizes: Record<string, number> = {};
  for (const k of keys) {
    sizes[k] = raiseCache.get(k)!.raises.length;
  }
  return { keys, sizes };
}

export function clearCache(date?: string): void {
  if (date) {
    raiseCache.delete(date);
  } else {
    raiseCache.clear();
  }
}
