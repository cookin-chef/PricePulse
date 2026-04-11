import { Resend } from "resend";
import type { PTRaise, Subscriber } from "@pricepulse/shared";
import { BUCKET_LABELS } from "@pricepulse/shared";

const resend = new Resend(process.env.RESEND_API_KEY!);

const FROM_EMAIL = "PricePulse <digest@pricepulse.io>";
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "https://pricepulse.io";

// ─── Welcome email ───────────────────────────────────────────────────────────

export async function sendWelcomeEmail(email: string, unsubscribeToken: string) {
  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: "Welcome to PricePulse — You're subscribed!",
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="background:#0F172A;color:#E2E8F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;margin:0;padding:0;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;padding:40px 20px;">
    <tr><td>
      <div style="text-align:center;margin-bottom:32px;">
        <span style="font-size:28px;font-weight:800;color:#22C55E;">PricePulse</span>
        <span style="color:#64748B;font-size:14px;display:block;margin-top:4px;">Analyst PT Raise Intelligence</span>
      </div>
      <div style="background:#1E293B;border-radius:12px;padding:32px;border:1px solid #334155;">
        <h1 style="color:#F1F5F9;font-size:22px;margin:0 0 16px;">You're in. 🎉</h1>
        <p style="color:#94A3B8;line-height:1.6;margin:0 0 16px;">
          Starting tomorrow morning at <strong style="color:#E2E8F0;">7:00 AM ET</strong>,
          you'll receive a daily digest of analyst price target raises from top-tier firms.
        </p>
        <p style="color:#94A3B8;line-height:1.6;margin:0 0 24px;">
          Your digest covers raises from reputable firms across three market cap buckets,
          so you catch every meaningful upgrade — from emerging small-caps to established mid-caps.
        </p>
        <div style="background:#0F172A;border-radius:8px;padding:16px;border:1px solid #22C55E33;">
          <p style="color:#22C55E;font-weight:600;margin:0 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:0.05em;">Your buckets</p>
          <p style="color:#CBD5E1;margin:4px 0;font-size:14px;">▸ Sub $2B Market Cap</p>
          <p style="color:#CBD5E1;margin:4px 0;font-size:14px;">▸ $2B–$5B Market Cap</p>
          <p style="color:#CBD5E1;margin:4px 0;font-size:14px;">▸ $5B–$10B Market Cap</p>
        </div>
      </div>
      <p style="text-align:center;color:#475569;font-size:12px;margin-top:24px;">
        Don't want emails?
        <a href="${BASE_URL}/unsubscribe?token=${unsubscribeToken}" style="color:#64748B;">Unsubscribe</a>
      </p>
    </td></tr>
  </table>
</body>
</html>
    `.trim(),
  });
}

// ─── Digest email ────────────────────────────────────────────────────────────

function ratingColor(rating: string): string {
  const r = rating.toLowerCase();
  if (r.includes("buy") || r.includes("outperform") || r.includes("overweight")) {
    return "#22C55E";
  }
  if (r.includes("neutral") || r.includes("hold") || r.includes("market")) {
    return "#EAB308";
  }
  return "#94A3B8";
}

function buildBucketTable(raises: PTRaise[], bucket: 1 | 2 | 3): string {
  if (raises.length === 0) return "";

  const bucketColors: Record<number, string> = {
    1: "#3B82F6",
    2: "#8B5CF6",
    3: "#F97316",
  };

  const color = bucketColors[bucket];
  const label = BUCKET_LABELS[bucket];

  const rows = raises
    .map(
      (r) => `
    <tr style="border-bottom:1px solid #1E293B;">
      <td style="padding:12px 8px;white-space:nowrap;">
        <span style="font-weight:700;color:#F1F5F9;font-size:14px;">${r.ticker}</span>
        <span style="display:block;color:#94A3B8;font-size:11px;margin-top:2px;">${r.company_name}</span>
      </td>
      <td style="padding:12px 8px;color:#94A3B8;font-size:13px;">${r.firm}</td>
      <td style="padding:12px 8px;text-align:right;white-space:nowrap;">
        <span style="color:#64748B;text-decoration:line-through;font-size:12px;">$${r.old_pt}</span>
        <span style="color:#22C55E;font-weight:600;font-size:14px;margin-left:4px;">$${r.new_pt}</span>
      </td>
      <td style="padding:12px 8px;text-align:right;color:#22C55E;font-weight:600;font-size:13px;">+${r.pct_change.toFixed(1)}%</td>
      <td style="padding:12px 8px;text-align:center;">
        <span style="background:${ratingColor(r.rating)}22;color:${ratingColor(r.rating)};border:1px solid ${ratingColor(r.rating)}44;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:600;white-space:nowrap;">
          ${r.rating}
        </span>
      </td>
      <td style="padding:12px 8px;text-align:right;color:#64748B;font-size:12px;">$${r.market_cap_b.toFixed(1)}B</td>
    </tr>`
    )
    .join("");

  return `
  <div style="margin-bottom:32px;">
    <div style="display:flex;align-items:center;margin-bottom:12px;border-left:3px solid ${color};padding-left:12px;">
      <span style="font-weight:700;color:#E2E8F0;font-size:15px;">${label}</span>
      <span style="margin-left:8px;background:${color}22;color:${color};border-radius:999px;padding:2px 8px;font-size:11px;font-weight:600;">${raises.length} raise${raises.length !== 1 ? "s" : ""}</span>
    </div>
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #1E293B;border-radius:8px;overflow:hidden;">
      <thead>
        <tr style="background:#1E293B;">
          <th style="padding:10px 8px;text-align:left;color:#64748B;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">Ticker</th>
          <th style="padding:10px 8px;text-align:left;color:#64748B;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">Firm</th>
          <th style="padding:10px 8px;text-align:right;color:#64748B;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">PT</th>
          <th style="padding:10px 8px;text-align:right;color:#64748B;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">% Change</th>
          <th style="padding:10px 8px;text-align:center;color:#64748B;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">Rating</th>
          <th style="padding:10px 8px;text-align:right;color:#64748B;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">Mkt Cap</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

export async function sendDigestEmail(
  subscriber: Subscriber,
  raises: PTRaise[],
  dateStr: string
): Promise<{ success: boolean; error?: string }> {
  const buckets: Record<1 | 2 | 3, PTRaise[]> = { 1: [], 2: [], 3: [] };

  for (const r of raises) {
    if (subscriber.buckets_selected.includes(r.bucket)) {
      buckets[r.bucket as 1 | 2 | 3].push(r);
    }
  }

  const total = Object.values(buckets).flat().length;
  if (total === 0) return { success: true }; // nothing relevant for this subscriber

  const formattedDate = new Date(dateStr + "T00:00:00Z").toLocaleDateString(
    "en-US",
    { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }
  );

  const bucketTables = [1, 2, 3]
    .filter((b) => subscriber.buckets_selected.includes(b))
    .map((b) => buildBucketTable(buckets[b as 1 | 2 | 3], b as 1 | 2 | 3))
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>PricePulse Digest</title>
</head>
<body style="background:#0F172A;color:#E2E8F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;margin:0;padding:0;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:680px;margin:0 auto;padding:32px 16px;">
    <tr><td>
      <!-- Header -->
      <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:32px;">
        <tr>
          <td>
            <span style="font-size:24px;font-weight:800;color:#22C55E;">PricePulse</span>
            <span style="display:block;color:#64748B;font-size:12px;margin-top:2px;text-transform:uppercase;letter-spacing:0.08em;">Analyst PT Intelligence</span>
          </td>
          <td style="text-align:right;">
            <span style="background:#22C55E22;color:#22C55E;border:1px solid #22C55E44;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:600;">
              ${total} PT Raise${total !== 1 ? "s" : ""} Today
            </span>
            <span style="display:block;color:#64748B;font-size:11px;margin-top:6px;">${formattedDate}</span>
          </td>
        </tr>
      </table>

      <!-- Divider -->
      <div style="height:1px;background:#1E293B;margin-bottom:32px;"></div>

      <!-- Bucket tables -->
      ${bucketTables}

      <!-- Divider -->
      <div style="height:1px;background:#1E293B;margin:32px 0 24px;"></div>

      <!-- Footer -->
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="color:#475569;font-size:11px;line-height:1.6;">
            <p style="margin:0 0 4px;">You're receiving this because you subscribed to PricePulse daily digests.</p>
            <p style="margin:0;">
              <a href="${BASE_URL}/archive" style="color:#64748B;text-decoration:none;">Browse archive</a>
              &nbsp;·&nbsp;
              <a href="${BASE_URL}/unsubscribe?token=${subscriber.unsubscribe_token}" style="color:#64748B;text-decoration:none;">Unsubscribe</a>
            </p>
          </td>
          <td style="text-align:right;color:#334155;font-size:10px;">
            <a href="${BASE_URL}" style="color:#22C55E;font-weight:700;text-decoration:none;font-size:13px;">PricePulse</a>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
  `.trim();

  try {
    const result = await resend.emails.send({
      from: FROM_EMAIL,
      to: subscriber.email,
      subject: `📈 PricePulse — ${total} PT Raise${total !== 1 ? "s" : ""} Today | ${formattedDate}`,
      html,
    });

    if (result.error) {
      return { success: false, error: result.error.message };
    }
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

// ─── Unsubscribe confirmed email ─────────────────────────────────────────────

export async function sendUnsubscribeConfirmEmail(email: string) {
  return resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: "You've been unsubscribed from PricePulse",
    html: `
<!DOCTYPE html>
<html>
<body style="background:#0F172A;color:#E2E8F0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:40px 20px;max-width:500px;margin:0 auto;">
  <h2 style="color:#22C55E;">PricePulse</h2>
  <p style="color:#94A3B8;">You've been successfully unsubscribed. You won't receive any more digest emails.</p>
  <p style="color:#94A3B8;font-size:13px;">Changed your mind? <a href="${BASE_URL}" style="color:#22C55E;">Re-subscribe here</a>.</p>
</body>
</html>
    `.trim(),
  });
}
