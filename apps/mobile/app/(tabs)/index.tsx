/**
 * Home screen — today's PT raises grouped by bucket
 */
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useEffect, useState, useCallback } from "react";
import { router } from "expo-router";
import { fetchRaises } from "@/lib/api";
import { BUCKET_LABELS } from "@pricepulse/shared";
import type { PTRaise } from "@pricepulse/shared";

const BUCKET_COLORS: Record<number, string> = {
  1: "#3B82F6",
  2: "#8B5CF6",
  3: "#F97316",
};

function RaiseCard({ raise }: { raise: PTRaise }) {
  return (
    <TouchableOpacity
      onPress={() => router.push(`/raise/${raise.id}`)}
      style={styles.card}
      activeOpacity={0.75}
    >
      <View style={styles.cardRow}>
        <View style={styles.cardLeft}>
          <Text style={styles.ticker}>{raise.ticker}</Text>
          <Text style={styles.company} numberOfLines={1}>
            {raise.company_name}
          </Text>
          <Text style={styles.firm}>{raise.firm}</Text>
        </View>
        <View style={styles.cardRight}>
          <View style={styles.ptRow}>
            <Text style={styles.oldPt}>${raise.old_pt}</Text>
            <Text style={styles.arrow}> → </Text>
            <Text style={styles.newPt}>${raise.new_pt}</Text>
          </View>
          <Text style={styles.pctChange}>+{raise.pct_change.toFixed(1)}%</Text>
          <View style={styles.ratingBadge}>
            <Text style={styles.ratingText}>{raise.rating}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

interface Section {
  bucket: 1 | 2 | 3;
  raises: PTRaise[];
}

export default function HomeScreen() {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState<string>("");

  const load = useCallback(async () => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const data = await fetchRaises(today);
      setDate(data.date);
      setSections([
        { bucket: 1, raises: data.buckets[1] },
        { bucket: 2, raises: data.buckets[2] },
        { bucket: 3, raises: data.buckets[3] },
      ]);
      setError(null);
    } catch (e) {
      setError("Failed to load raises. Pull down to retry.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function onRefresh() {
    setRefreshing(true);
    load();
  }

  const total = sections.reduce((sum, s) => sum + s.raises.length, 0);
  const formattedDate = date
    ? new Date(date + "T00:00:00Z").toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    : "";

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#22C55E" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>PricePulse</Text>
          {formattedDate ? (
            <Text style={styles.headerDate}>{formattedDate}</Text>
          ) : null}
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{total} raises</Text>
        </View>
      </View>

      {error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={sections.filter((s) => s.raises.length > 0)}
          keyExtractor={(s) => String(s.bucket)}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#22C55E"
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No raises today</Text>
              <Text style={styles.emptySubtitle}>
                Pull down to refresh or check back tomorrow morning.
              </Text>
            </View>
          }
          renderItem={({ item: section }) => (
            <View style={styles.section}>
              {/* Bucket header */}
              <View
                style={[
                  styles.bucketHeader,
                  { borderLeftColor: BUCKET_COLORS[section.bucket] },
                ]}
              >
                <Text style={styles.bucketLabel}>
                  {BUCKET_LABELS[section.bucket]}
                </Text>
                <View
                  style={[
                    styles.bucketBadge,
                    { borderColor: BUCKET_COLORS[section.bucket] + "44" },
                  ]}
                >
                  <Text
                    style={[
                      styles.bucketBadgeText,
                      { color: BUCKET_COLORS[section.bucket] },
                    ]}
                  >
                    {section.raises.length}
                  </Text>
                </View>
              </View>

              {/* Raises */}
              {section.raises.map((r) => (
                <RaiseCard key={r.id} raise={r} />
              ))}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  headerTitle: {
    color: "#22C55E",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  headerDate: { color: "#64748B", fontSize: 12, marginTop: 2 },
  countBadge: {
    backgroundColor: "#22C55E22",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#22C55E44",
  },
  countText: { color: "#22C55E", fontSize: 12, fontWeight: "600" },
  list: { padding: 16, paddingBottom: 40 },
  section: { marginBottom: 24 },
  bucketHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderLeftWidth: 3,
    paddingLeft: 10,
    marginBottom: 10,
  },
  bucketLabel: { color: "#E2E8F0", fontSize: 14, fontWeight: "700" },
  bucketBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  bucketBadgeText: { fontSize: 11, fontWeight: "600" },
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  cardRow: { flexDirection: "row", justifyContent: "space-between" },
  cardLeft: { flex: 1, marginRight: 12 },
  cardRight: { alignItems: "flex-end" },
  ticker: { color: "#F1F5F9", fontSize: 16, fontWeight: "700" },
  company: { color: "#94A3B8", fontSize: 11, marginTop: 2 },
  firm: { color: "#64748B", fontSize: 11, marginTop: 4 },
  ptRow: { flexDirection: "row", alignItems: "center" },
  oldPt: { color: "#475569", fontSize: 12, textDecorationLine: "line-through" },
  arrow: { color: "#334155", fontSize: 12 },
  newPt: { color: "#22C55E", fontSize: 15, fontWeight: "700" },
  pctChange: {
    color: "#22C55E",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 4,
  },
  ratingBadge: {
    marginTop: 6,
    backgroundColor: "#22C55E22",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "#22C55E33",
  },
  ratingText: { color: "#22C55E", fontSize: 10, fontWeight: "600" },
  empty: { alignItems: "center", marginTop: 80 },
  emptyTitle: { color: "#64748B", fontSize: 18, fontWeight: "600", marginBottom: 8 },
  emptySubtitle: { color: "#475569", fontSize: 13, textAlign: "center", lineHeight: 20 },
  errorText: { color: "#EF4444", fontSize: 14, textAlign: "center", lineHeight: 22, padding: 20 },
});
