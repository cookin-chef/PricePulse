/**
 * Raise detail screen — shown when user taps a raise card
 */
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, Stack } from "expo-router";
import { useEffect, useState } from "react";
import type { PTRaise } from "@pricepulse/shared";
import { BUCKET_LABELS, formatMarketCap } from "@pricepulse/shared";

const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? "https://pricepulse.io";

const BUCKET_COLORS: Record<number, string> = {
  1: "#3B82F6",
  2: "#8B5CF6",
  3: "#F97316",
};

export default function RaiseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [raise, setRaise] = useState<PTRaise | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRaise() {
      try {
        // Fetch today's raises and find by ID
        const today = new Date().toISOString().split("T")[0];
        const res = await fetch(`${API_BASE}/api/raises?date=${today}`);
        const data = await res.json();
        const found = data.raises?.find((r: PTRaise) => r.id === id);
        setRaise(found ?? null);
      } catch {
        setRaise(null);
      } finally {
        setLoading(false);
      }
    }
    loadRaise();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#22C55E" />
      </View>
    );
  }

  if (!raise) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Raise not found.</Text>
      </View>
    );
  }

  const bucketColor = BUCKET_COLORS[raise.bucket];
  const ptChange = raise.new_pt - raise.old_pt;
  const ptChangePct = ((ptChange / raise.old_pt) * 100).toFixed(1);

  return (
    <>
      <Stack.Screen options={{ title: raise.ticker }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.headerCard}>
          <View style={styles.tickerRow}>
            <Text style={styles.ticker}>{raise.ticker}</Text>
            <View style={[styles.bucketBadge, { borderColor: bucketColor + "44" }]}>
              <Text style={[styles.bucketBadgeText, { color: bucketColor }]}>
                {BUCKET_LABELS[raise.bucket]}
              </Text>
            </View>
          </View>
          <Text style={styles.company}>{raise.company_name}</Text>
        </View>

        {/* PT change hero */}
        <View style={styles.ptCard}>
          <View style={styles.ptRow}>
            <View style={styles.ptBlock}>
              <Text style={styles.ptCaption}>Old PT</Text>
              <Text style={styles.oldPt}>${raise.old_pt}</Text>
            </View>
            <Text style={styles.ptArrow}>→</Text>
            <View style={styles.ptBlock}>
              <Text style={styles.ptCaption}>New PT</Text>
              <Text style={styles.newPt}>${raise.new_pt}</Text>
            </View>
          </View>
          <View style={styles.changeRow}>
            <View style={styles.changeBadge}>
              <Text style={styles.changeText}>+${ptChange.toFixed(2)} (+{ptChangePct}%)</Text>
            </View>
          </View>
        </View>

        {/* Details */}
        <View style={styles.detailsCard}>
          <DetailRow label="Firm" value={raise.firm} />
          {raise.analyst && <DetailRow label="Analyst" value={raise.analyst} />}
          <DetailRow label="Rating" value={raise.rating} highlight />
          <DetailRow label="Market cap" value={formatMarketCap(raise.market_cap_b)} />
          <DetailRow label="Date" value={raise.date} />
        </View>

        {/* Source link */}
        {raise.source_url ? (
          <TouchableOpacity
            style={styles.sourceButton}
            onPress={() => Linking.openURL(raise.source_url)}
            activeOpacity={0.8}
          >
            <Text style={styles.sourceButtonText}>View source article →</Text>
          </TouchableOpacity>
        ) : null}

        <Text style={styles.disclaimer}>Not financial advice.</Text>
      </ScrollView>
    </>
  );
}

function DetailRow({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, highlight && styles.detailValueHighlight]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  content: { padding: 16, paddingBottom: 48 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0F172A" },
  errorText: { color: "#94A3B8", fontSize: 14 },
  headerCard: {
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  tickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  ticker: { color: "#F1F5F9", fontSize: 26, fontWeight: "800" },
  company: { color: "#94A3B8", fontSize: 14 },
  bucketBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  bucketBadgeText: { fontSize: 11, fontWeight: "600" },
  ptCard: {
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#22C55E33",
  },
  ptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
    marginBottom: 16,
  },
  ptBlock: { alignItems: "center" },
  ptCaption: { color: "#64748B", fontSize: 11, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 },
  oldPt: { color: "#475569", fontSize: 22, fontWeight: "600", textDecorationLine: "line-through" },
  ptArrow: { color: "#334155", fontSize: 22 },
  newPt: { color: "#22C55E", fontSize: 28, fontWeight: "800" },
  changeRow: { alignItems: "center" },
  changeBadge: {
    backgroundColor: "#22C55E15",
    borderWidth: 1,
    borderColor: "#22C55E33",
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  changeText: { color: "#22C55E", fontSize: 15, fontWeight: "700" },
  detailsCard: {
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#334155",
    overflow: "hidden",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  detailLabel: { color: "#64748B", fontSize: 13 },
  detailValue: { color: "#E2E8F0", fontSize: 13, fontWeight: "600" },
  detailValueHighlight: { color: "#22C55E" },
  sourceButton: {
    backgroundColor: "#1E293B",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
    marginBottom: 16,
  },
  sourceButtonText: { color: "#22C55E", fontSize: 14, fontWeight: "600" },
  disclaimer: { color: "#334155", fontSize: 11, textAlign: "center", marginTop: 8 },
});
