import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";
import { BUCKET_LABELS } from "@pricepulse/shared";
import type { PTRaise } from "@pricepulse/shared";

// ─── Types ───────────────────────────────────────────────────────────────────

interface DigestEmailProps {
  raises: PTRaise[];
  date: string;
  buckets_selected?: number[];
  unsubscribeUrl: string;
  archiveUrl?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function ratingBg(rating: string): string {
  const r = rating.toLowerCase();
  if (r.includes("buy") || r.includes("outperform") || r.includes("overweight")) {
    return "#166534";
  }
  if (r.includes("neutral") || r.includes("hold")) return "#854D0E";
  return "#1E293B";
}

function ratingColor(rating: string): string {
  const r = rating.toLowerCase();
  if (r.includes("buy") || r.includes("outperform") || r.includes("overweight")) {
    return "#22C55E";
  }
  if (r.includes("neutral") || r.includes("hold")) return "#EAB308";
  return "#94A3B8";
}

const BUCKET_LEFT_BORDER: Record<number, string> = {
  1: "#3B82F6",
  2: "#8B5CF6",
  3: "#F97316",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function RaiseRow({ raise }: { raise: PTRaise }) {
  const pctStr = `+${raise.pct_change.toFixed(1)}%`;

  return (
    <Row
      style={{
        borderBottom: "1px solid #1E293B",
        padding: "0",
      }}
    >
      {/* Ticker + Company */}
      <Column style={{ padding: "10px 8px", minWidth: "80px" }}>
        <Text
          style={{
            margin: 0,
            fontWeight: "700",
            color: "#F1F5F9",
            fontSize: "14px",
            lineHeight: "1",
          }}
        >
          {raise.ticker}
        </Text>
        <Text
          style={{
            margin: "3px 0 0",
            color: "#94A3B8",
            fontSize: "11px",
            lineHeight: "1",
          }}
        >
          {raise.company_name}
        </Text>
      </Column>

      {/* Firm */}
      <Column style={{ padding: "10px 8px" }}>
        <Text
          style={{ margin: 0, color: "#94A3B8", fontSize: "12px" }}
        >
          {raise.firm}
        </Text>
      </Column>

      {/* Old → New PT */}
      <Column style={{ padding: "10px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
        <Text style={{ margin: 0, display: "inline" }}>
          <span style={{ color: "#475569", textDecoration: "line-through", fontSize: "11px" }}>
            ${raise.old_pt}
          </span>
          {"  "}
          <span style={{ color: "#22C55E", fontWeight: "700", fontSize: "14px" }}>
            ${raise.new_pt}
          </span>
        </Text>
      </Column>

      {/* % Change */}
      <Column style={{ padding: "10px 8px", textAlign: "right" }}>
        <Text
          style={{
            margin: 0,
            color: "#22C55E",
            fontWeight: "700",
            fontSize: "13px",
          }}
        >
          {pctStr}
        </Text>
      </Column>

      {/* Rating badge */}
      <Column style={{ padding: "10px 8px", textAlign: "center" }}>
        <span
          style={{
            backgroundColor: ratingBg(raise.rating),
            color: ratingColor(raise.rating),
            borderRadius: "999px",
            padding: "2px 8px",
            fontSize: "10px",
            fontWeight: "600",
          }}
        >
          {raise.rating}
        </span>
      </Column>

      {/* Market cap */}
      <Column style={{ padding: "10px 8px", textAlign: "right" }}>
        <Text
          style={{ margin: 0, color: "#64748B", fontSize: "11px" }}
        >
          ${raise.market_cap_b.toFixed(1)}B
        </Text>
      </Column>
    </Row>
  );
}

function BucketSection({
  bucket,
  raises,
}: {
  bucket: 1 | 2 | 3;
  raises: PTRaise[];
}) {
  if (raises.length === 0) return null;

  return (
    <Section
      style={{
        marginBottom: "28px",
        borderLeft: `3px solid ${BUCKET_LEFT_BORDER[bucket]}`,
        paddingLeft: "12px",
      }}
    >
      {/* Bucket header */}
      <Row style={{ marginBottom: "12px" }}>
        <Column>
          <Text
            style={{
              margin: 0,
              fontWeight: "700",
              color: "#E2E8F0",
              fontSize: "14px",
              display: "inline",
            }}
          >
            {BUCKET_LABELS[bucket]}
          </Text>
          {"  "}
          <span
            style={{
              backgroundColor: `${BUCKET_LEFT_BORDER[bucket]}22`,
              color: BUCKET_LEFT_BORDER[bucket],
              borderRadius: "999px",
              padding: "1px 7px",
              fontSize: "10px",
              fontWeight: "600",
            }}
          >
            {raises.length} raise{raises.length !== 1 ? "s" : ""}
          </span>
        </Column>
      </Row>

      {/* Table */}
      <Section
        style={{
          border: "1px solid #1E293B",
          borderRadius: "8px",
          overflow: "hidden",
        }}
      >
        {/* Header row */}
        <Row
          style={{
            backgroundColor: "#1E293B",
            padding: "0",
          }}
        >
          {["Ticker", "Firm", "PT", "% Chg", "Rating", "Mkt Cap"].map(
            (h) => (
              <Column key={h} style={{ padding: "8px 8px" }}>
                <Text
                  style={{
                    margin: 0,
                    color: "#64748B",
                    fontSize: "10px",
                    fontWeight: "600",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    textAlign:
                      ["PT", "% Chg", "Mkt Cap"].includes(h)
                        ? "right"
                        : "center" === h
                        ? "center"
                        : "left",
                  }}
                >
                  {h}
                </Text>
              </Column>
            )
          )}
        </Row>

        {/* Data rows */}
        {raises.map((r) => (
          <RaiseRow key={r.id} raise={r} />
        ))}
      </Section>
    </Section>
  );
}

// ─── Main email component ─────────────────────────────────────────────────────

export default function DigestEmail({
  raises,
  date,
  buckets_selected = [1, 2, 3],
  unsubscribeUrl,
  archiveUrl = "https://pricepulse.io/archive",
}: DigestEmailProps) {
  const formattedDate = new Date(date + "T00:00:00Z").toLocaleDateString(
    "en-US",
    {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }
  );

  const filteredRaises = raises.filter((r) =>
    buckets_selected.includes(r.bucket)
  );

  const buckets: Record<1 | 2 | 3, PTRaise[]> = {
    1: filteredRaises.filter((r) => r.bucket === 1),
    2: filteredRaises.filter((r) => r.bucket === 2),
    3: filteredRaises.filter((r) => r.bucket === 3),
  };

  const total = filteredRaises.length;
  const previewText = `${total} analyst price target raise${total !== 1 ? "s" : ""} today — ${formattedDate}`;

  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Body
        style={{
          backgroundColor: "#0F172A",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          margin: 0,
          padding: 0,
        }}
      >
        <Container
          style={{
            maxWidth: "680px",
            margin: "0 auto",
            padding: "32px 16px",
          }}
        >
          {/* ── Header ── */}
          <Section style={{ marginBottom: "28px" }}>
            <Row>
              <Column>
                <Heading
                  style={{
                    margin: 0,
                    fontSize: "22px",
                    fontWeight: "800",
                    color: "#22C55E",
                    letterSpacing: "-0.02em",
                  }}
                >
                  PricePulse
                </Heading>
                <Text
                  style={{
                    margin: "3px 0 0",
                    color: "#475569",
                    fontSize: "11px",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}
                >
                  Analyst PT Intelligence
                </Text>
              </Column>
              <Column style={{ textAlign: "right" }}>
                <span
                  style={{
                    backgroundColor: "#22C55E22",
                    color: "#22C55E",
                    border: "1px solid #22C55E44",
                    borderRadius: "999px",
                    padding: "4px 12px",
                    fontSize: "12px",
                    fontWeight: "600",
                  }}
                >
                  {total} Raise{total !== 1 ? "s" : ""} Today
                </span>
                <Text
                  style={{
                    margin: "6px 0 0",
                    color: "#64748B",
                    fontSize: "11px",
                    textAlign: "right",
                  }}
                >
                  {formattedDate}
                </Text>
              </Column>
            </Row>
          </Section>

          <Hr style={{ borderColor: "#1E293B", marginBottom: "28px" }} />

          {/* ── Bucket sections ── */}
          {total === 0 ? (
            <Section style={{ textAlign: "center", padding: "32px 0" }}>
              <Text style={{ color: "#64748B", fontSize: "14px" }}>
                No price target raises recorded for today.
              </Text>
            </Section>
          ) : (
            ([1, 2, 3] as const)
              .filter((b) => buckets_selected.includes(b))
              .map((b) => (
                <BucketSection key={b} bucket={b} raises={buckets[b]} />
              ))
          )}

          <Hr style={{ borderColor: "#1E293B", margin: "28px 0 20px" }} />

          {/* ── Footer ── */}
          <Section>
            <Row>
              <Column>
                <Text
                  style={{ margin: 0, color: "#475569", fontSize: "11px", lineHeight: "1.6" }}
                >
                  You're receiving this because you subscribed to PricePulse daily digests.
                  <br />
                  <Link href={archiveUrl} style={{ color: "#64748B" }}>
                    Browse archive
                  </Link>
                  {" · "}
                  <Link href={unsubscribeUrl} style={{ color: "#64748B" }}>
                    Unsubscribe
                  </Link>
                </Text>
              </Column>
              <Column style={{ textAlign: "right" }}>
                <Link
                  href="https://pricepulse.io"
                  style={{
                    color: "#22C55E",
                    fontWeight: "700",
                    fontSize: "13px",
                    textDecoration: "none",
                  }}
                >
                  PricePulse
                </Link>
              </Column>
            </Row>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

DigestEmail.PreviewProps = {
  raises: [
    {
      id: "1",
      ticker: "ACDC",
      company_name: "ProFrac Holding",
      firm: "Needham",
      analyst: "Jane Smith",
      old_pt: 8,
      new_pt: 12,
      pct_change: 50,
      rating: "Buy",
      market_cap_b: 0.9,
      bucket: 1,
      date: "2024-04-10",
      source_url: "https://example.com",
      created_at: new Date().toISOString(),
    },
    {
      id: "2",
      ticker: "AGIO",
      company_name: "Agios Pharmaceuticals",
      firm: "Piper Sandler",
      analyst: null,
      old_pt: 44,
      new_pt: 58,
      pct_change: 31.8,
      rating: "Overweight",
      market_cap_b: 2.8,
      bucket: 2,
      date: "2024-04-10",
      source_url: "https://example.com",
      created_at: new Date().toISOString(),
    },
    {
      id: "3",
      ticker: "NET",
      company_name: "Cloudflare",
      firm: "Baird",
      analyst: null,
      old_pt: 95,
      new_pt: 115,
      pct_change: 21.1,
      rating: "Outperform",
      market_cap_b: 8.7,
      bucket: 3,
      date: "2024-04-10",
      source_url: "https://example.com",
      created_at: new Date().toISOString(),
    },
  ] as PTRaise[],
  date: "2024-04-10",
  buckets_selected: [1, 2, 3],
  unsubscribeUrl: "https://pricepulse.io/unsubscribe?token=example",
  archiveUrl: "https://pricepulse.io/archive",
} satisfies DigestEmailProps;
