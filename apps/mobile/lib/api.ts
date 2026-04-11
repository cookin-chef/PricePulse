import type { RaisesResponse } from "@pricepulse/shared";

const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? "https://pricepulse.io";

export async function fetchRaises(
  date?: string,
  buckets?: number[]
): Promise<RaisesResponse> {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  if (buckets?.length) params.set("bucket", buckets.join(","));

  const res = await fetch(`${API_BASE}/api/raises?${params.toString()}`);
  if (!res.ok) throw new Error("Failed to fetch raises");
  return res.json() as Promise<RaisesResponse>;
}
