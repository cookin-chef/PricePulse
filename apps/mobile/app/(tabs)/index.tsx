/**
 * Home screen — today's PT raises, filtered by user interests
 */
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useEffect, useState, useCallback } from "react";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetchRaises } from "@/lib/api";
import { BUCKET_LABELS, INTEREST_CATEGORIES } from "@pricepulse/shared";
import type { PTRaise, InterestCategory } from "@pricepulse/shared";

const INTERESTS_KEY = "pp_interests";

const BUCKET_COLORS: Record<number, string> = {
  1: "#3B82F6",
  2: "#8B5CF6",
  3: "#F97316",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function CategoryChip({
  cat,
  active,
  count,
  onPress,
}: {
  cat: { id: string; label: string; emoji: string; color: string } | null;
  active: boolean;
  count: number;
  onPress: () => void;
}) {
  const isAll = cat === null;
  const color = isAll ? "#22C55E" : cat.color;
  const label = isAll ? "All" : cat.label;
  const emoji = isAll ? "✦" : cat.emoji;

  return (
    <TouchableOpacity
      style={[
        styles.chip,
        active && {
          borderColor: color + "60",
          backgroundColor: color + "18",
        },
      ]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={styles.chipEmoji}>{emoji}</Text>
      <Text style={[styles.chipLabel, active && { color }]}>{label}</Text>
      {count > 0 && (
        <View
          style={[
            styles.chipBadge,
            { backgroundColor: active ? color + "30" : "#334155" },
          ]}
        >
          <Text style={[styles.chipBadgeText, active && { color }]}>
            {count}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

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
          <Text style={styles.firm} numberOfLines={1}>{raise.firm}</Text>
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

interface BucketSection {
  bucket: 1 | 2 | 3;
  raises: PTRaise[];
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const [allRaises, setAllRaises] = useState<PTRaise[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState<string>("");

  // Load interests from storage
  useEffect(() => {
    AsyncStorage.getItem(INTERESTS_KEY)
      .then((stored) => {
        if (stored) {
          const parsed = JSON.parse(stored) as string[];
          if (Array.isArray(parsed)) setInterests(parsed);
        }
      })
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const data = await fetchRaises(today);
      setDate(data.date);
      setAllRaises(data.raises ?? []);
      setError(null);
    } catch {
      setError("Failed to load. Pull down to retry.");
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

  // My interest categories (sorted by most raises today)
  const myCategories = INTEREST_CATEGORIES.filter(
    (c) => interests.length === 0 || interests.includes(c.id)
  );

  // Count raises per category
  function countForCat(catId: string) {
    return allRaises.filter((r) => (r.tags ?? []).includes(catId)).length;
  }

  // Filter raises by active chip
  const filteredRaises =
    activeFilter === "all"
      ? interests.length === 0
        ? allRaises
        : allRaises.filter((r) =>
            (r.tags ?? []).some((t) => interests.includes(t))
          )
      : allRaises.filter((r) => (r.tags ?? []).includes(activeFilter));

  // Group by bucket
  const sections: BucketSection[] = [
    { bucket: 1, raises: filteredRaises.filter((r) => r.bucket === 1) },
    { bucket: 2, raises: filteredRaises.filter((r) => r.bucket === 2) },
    { bucket: 3, raises: filteredRaises.filter((r) => r.bucket === 3) },
  ].filter((s) => s.raises.length > 0);

  const total = filteredRaises.length;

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
          <Text style={styles.headerLogo}>
            Price<Text style={styles.headerLogoPulse}>Pulse</Text>
          </Text>
          {formattedDate ? (
            <Text style={styles.headerDate}>{formattedDate}</Text>
          ) : null}
        </View>
        <View style={styles.countBadge}>
          <View style={styles.pulseDot} />
          <Text style={styles.countText}>{total} raises</Text>
        </View>
      </View>

      {/* Category filter chips */}
      {myCategories.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chipsContent}
        >
          <CategoryChip
            cat={null}
            active={activeFilter === "all"}
            count={filteredRaises.length}
            onPress={() => setActiveFilter("all")}
          />
          {myCategories.map((cat) => (
            <CategoryChip
              key={cat.id}
              cat={cat}
              active={activeFilter === cat.id}
              count={countForCat(cat.id)}
              onPress={() =>
                setActiveFilter(
                  activeFilter === cat.id ? "all" : cat.id
                )
              }
            />
          ))}
        </ScrollView>
      )}

      {/* Raises list */}
      {error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={sections}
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
              <Text style={styles.emptyTitle}>
                {allRaises.length === 0
                  ? "No raises today yet"
                  : "Nothing matches your interests today"}
              </Text>
              <Text style={styles.emptySub}>
                {allRaises.length === 0
                  ? "Analyst PT data arrives at 6:30 AM ET on trading days."
                  : "Try tapping "All" or update your interests."}
              </Text>
              {allRaises.length > 0 && activeFilter !== "all" && (
                <TouchableOpacity
                  style={styles.clearBtn}
                  onPress={() => setActiveFilter("all")}
                >
                  <Text style={styles.clearBtnText}>Show all raises</Text>
                </TouchableOpacity>
              )}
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
                    {
                      borderColor: BUCKET_COLORS[section.bucket] + "44",
                      backgroundColor: BUCKET_COLORS[section.bucket] + "14",
                    },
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  headerLogo: {
    color: "#F1F5F9",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  headerLogoPulse: { color: "#22C55E" },
  headerDate: { color: "#64748B", fontSize: 11, marginTop: 1 },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#22C55E14",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#22C55E33",
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#22C55E",
  },
  countText: { color: "#22C55E", fontSize: 12, fontWeight: "600" },
  chipsScroll: {
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
    flexShrink: 0,
  },
  chipsContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    flexDirection: "row",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#334155",
    backgroundColor: "transparent",
  },
  chipEmoji: { fontSize: 12 },
  chipLabel: { color: "#64748B", fontSize: 12, fontWeight: "600" },
  chipBadge: {
    borderRadius: 999,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 18,
    alignItems: "center",
  },
  chipBadgeText: { color: "#94A3B8", fontSize: 10, fontWeight: "700" },
  list: { padding: 16, paddingBottom: 40 },
  section: { marginBottom: 24 },
  bucketHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderLeftWidth: 2,
    paddingLeft: 10,
    marginBottom: 10,
  },
  bucketLabel: { color: "#E2E8F0", fontSize: 13, fontWeight: "700" },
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
    padding: 12,
    marginBottom: 7,
    borderWidth: 1,
    borderColor: "#334155",
  },
  cardRow: { flexDirection: "row", justifyContent: "space-between" },
  cardLeft: { flex: 1, marginRight: 12 },
  cardRight: { alignItems: "flex-end" },
  ticker: { color: "#F1F5F9", fontSize: 15, fontWeight: "700" },
  company: { color: "#94A3B8", fontSize: 11, marginTop: 2 },
  firm: { color: "#64748B", fontSize: 11, marginTop: 3 },
  ptRow: { flexDirection: "row", alignItems: "center" },
  oldPt: { color: "#475569", fontSize: 11, textDecorationLine: "line-through" },
  arrow: { color: "#334155", fontSize: 11 },
  newPt: { color: "#22C55E", fontSize: 15, fontWeight: "700" },
  pctChange: {
    color: "#22C55E",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 3,
  },
  ratingBadge: {
    marginTop: 5,
    backgroundColor: "#22C55E14",
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "#22C55E22",
  },
  ratingText: { color: "#22C55E", fontSize: 10, fontWeight: "600" },
  empty: { alignItems: "center", marginTop: 72 },
  emptyTitle: { color: "#64748B", fontSize: 16, fontWeight: "600", marginBottom: 8 },
  emptySub: {
    color: "#475569",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 32,
    marginBottom: 20,
  },
  clearBtn: {
    backgroundColor: "#1E293B",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#334155",
  },
  clearBtnText: { color: "#22C55E", fontSize: 13, fontWeight: "600" },
  errorText: {
    color: "#EF4444",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
    padding: 20,
  },
});
