import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";

interface WelcomeEmailProps {
  unsubscribeUrl: string;
  buckets?: number[];
}

export default function WelcomeEmail({
  unsubscribeUrl,
  buckets = [1, 2, 3],
}: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to PricePulse — your first digest arrives tomorrow at 7 AM ET</Preview>
      <Body
        style={{
          backgroundColor: "#0F172A",
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          margin: 0,
          padding: 0,
        }}
      >
        <Container style={{ maxWidth: "520px", margin: "0 auto", padding: "40px 20px" }}>
          {/* Logo */}
          <Section style={{ textAlign: "center", marginBottom: "28px" }}>
            <Heading
              style={{ margin: 0, color: "#22C55E", fontSize: "26px", fontWeight: "800" }}
            >
              PricePulse
            </Heading>
            <Text
              style={{
                margin: "4px 0 0",
                color: "#475569",
                fontSize: "11px",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Analyst PT Intelligence
            </Text>
          </Section>

          {/* Card */}
          <Section
            style={{
              backgroundColor: "#1E293B",
              borderRadius: "12px",
              padding: "28px 28px",
              border: "1px solid #334155",
              marginBottom: "24px",
            }}
          >
            <Heading
              as="h2"
              style={{ margin: "0 0 14px", color: "#F1F5F9", fontSize: "20px" }}
            >
              You&apos;re in. 🎉
            </Heading>

            <Text style={{ margin: "0 0 14px", color: "#94A3B8", lineHeight: "1.6", fontSize: "14px" }}>
              Starting tomorrow morning at{" "}
              <strong style={{ color: "#E2E8F0" }}>7:00 AM ET</strong>, you&apos;ll receive a daily
              digest of analyst price target raises from top-tier Wall Street firms.
            </Text>

            <Text style={{ margin: "0 0 20px", color: "#94A3B8", lineHeight: "1.6", fontSize: "14px" }}>
              Your digest covers only confirmed <strong style={{ color: "#E2E8F0" }}>raises</strong>{" "}
              (never cuts or reiterations) from reputable firms that move the needle.
            </Text>

            {/* Bucket list */}
            <Section
              style={{
                backgroundColor: "#0F172A",
                borderRadius: "8px",
                padding: "14px 16px",
                border: "1px solid #22C55E33",
              }}
            >
              <Text
                style={{
                  margin: "0 0 8px",
                  color: "#22C55E",
                  fontWeight: "600",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                Your buckets
              </Text>
              {buckets.includes(1) && (
                <Text style={{ margin: "4px 0", color: "#CBD5E1", fontSize: "13px" }}>
                  ▸ Sub $2B Market Cap
                </Text>
              )}
              {buckets.includes(2) && (
                <Text style={{ margin: "4px 0", color: "#CBD5E1", fontSize: "13px" }}>
                  ▸ $2B–$5B Market Cap
                </Text>
              )}
              {buckets.includes(3) && (
                <Text style={{ margin: "4px 0", color: "#CBD5E1", fontSize: "13px" }}>
                  ▸ $5B–$10B Market Cap
                </Text>
              )}
            </Section>
          </Section>

          <Hr style={{ borderColor: "#1E293B", marginBottom: "16px" }} />

          <Text style={{ margin: 0, color: "#475569", fontSize: "11px", textAlign: "center" }}>
            Don&apos;t want emails?{" "}
            <Link href={unsubscribeUrl} style={{ color: "#64748B" }}>
              Unsubscribe
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

WelcomeEmail.PreviewProps = {
  unsubscribeUrl: "https://pricepulse.io/unsubscribe?token=example",
  buckets: [1, 2, 3],
} satisfies WelcomeEmailProps;
