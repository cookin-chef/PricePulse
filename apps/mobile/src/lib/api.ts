import Constants from 'expo-constants';
import type { PTRaise } from '@pricepulse/shared';

const API_BASE: string =
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  process.env.EXPO_PUBLIC_API_URL ??
  'http://localhost:3000';

export async function fetchRaises(date: string): Promise<PTRaise[]> {
  const res = await fetch(`${API_BASE}/api/raises?date=${date}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return (data.raises ?? []) as PTRaise[];
}
