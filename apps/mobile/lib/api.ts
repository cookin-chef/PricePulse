import type { PTRaise, RaisesResponse } from "@pricepulse/shared";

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

export async function subscribe(
  email: string,
  buckets: number[],
  pushToken?: string
) {
  const res = await fetch(`${API_BASE}/api/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, buckets_selected: buckets }),
  });

  const data = await res.json();

  // If push token provided, update it separately via Supabase
  if (pushToken && data.success) {
    await updatePushToken(email, pushToken);
  }

  return data as { success: boolean; message: string };
}

export async function updatePushToken(email: string, pushToken: string) {
  const res = await fetch(`${API_BASE}/api/push-token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, push_token: pushToken }),
  });
  return res.json();
}
