import { NextRequest, NextResponse } from "next/server";
import { getCachedRaises } from "@/lib/raises-cache";
import type { PTRaise, RaisesResponse } from "@pricepulse/shared";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const date =
    searchParams.get("date") ?? new Date().toISOString().split("T")[0];
  const bucketParam = searchParams.get("bucket");

  const { raises: all } = await getCachedRaises(date);

  // Optional bucket filter
  const bucketFilter = bucketParam
    ? bucketParam.split(",").map(Number).filter((n) => [1, 2, 3].includes(n))
    : null;

  const raises: PTRaise[] = bucketFilter
    ? all.filter((r) => bucketFilter.includes(r.bucket))
    : all;

  const grouped: RaisesResponse["buckets"] = {
    1: raises.filter((r) => r.bucket === 1),
    2: raises.filter((r) => r.bucket === 2),
    3: raises.filter((r) => r.bucket === 3),
  };

  return NextResponse.json<RaisesResponse>({ raises, date, buckets: grouped });
}
