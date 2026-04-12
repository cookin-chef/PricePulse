import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PTRaise } from '@pricepulse/shared';

const CACHE_KEY_PREFIX = 'pp_upgrades_';
const CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours

export async function getCachedRaises(date: string): Promise<PTRaise[] | null> {
  try {
    const raw = await AsyncStorage.getItem(`${CACHE_KEY_PREFIX}${date}`);
    if (!raw) return null;
    const { raises, fetched_at } = JSON.parse(raw);
    if (Date.now() - fetched_at > CACHE_TTL) {
      await AsyncStorage.removeItem(`${CACHE_KEY_PREFIX}${date}`);
      return null;
    }
    return raises as PTRaise[];
  } catch {
    return null;
  }
}

export async function setCachedRaises(date: string, raises: PTRaise[]): Promise<void> {
  try {
    await AsyncStorage.setItem(
      `${CACHE_KEY_PREFIX}${date}`,
      JSON.stringify({ raises, fetched_at: Date.now() }),
    );
  } catch {
    // Storage full or unavailable — ignore
  }
}

export async function getInterests(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem('pp_interests');
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export async function setInterests(interests: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem('pp_interests', JSON.stringify(interests));
  } catch {}
}

export async function isFirstVisit(): Promise<boolean> {
  try {
    const visited = await AsyncStorage.getItem('pp_visited');
    return visited === null;
  } catch {
    return false;
  }
}

export async function markVisited(): Promise<void> {
  try {
    await AsyncStorage.setItem('pp_visited', 'true');
  } catch {}
}
