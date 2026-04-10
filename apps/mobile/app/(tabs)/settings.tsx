/**
 * Settings screen — toggle buckets, notification time preference
 */
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
} from "react-native";
import { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BUCKET_LABELS } from "@pricepulse/shared";
import { registerForPushNotifications } from "@/lib/notifications";
import { updatePushToken } from "@/lib/api";

const BUCKET_COLORS: Record<number, string> = {
  1: "#3B82F6",
  2: "#8B5CF6",
  3: "#F97316",
};

export default function SettingsScreen() {
  const [buckets, setBuckets] = useState<number[]>([1, 2, 3]);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const savedEmail = await AsyncStorage.getItem("subscribed_email");
      const savedBuckets = await AsyncStorage.getItem("subscribed_buckets");
      const savedPush = await AsyncStorage.getItem("push_token");

      if (savedEmail) setEmail(savedEmail);
      if (savedBuckets) {
        try {
          setBuckets(JSON.parse(savedBuckets));
        } catch {
          setBuckets([1, 2, 3]);
        }
      }
      if (savedPush) setPushEnabled(true);
    }
    load();
  }, []);

  function toggleBucket(b: number) {
    const next = buckets.includes(b)
      ? buckets.filter((x) => x !== b)
      : [...buckets, b].sort();

    if (next.length === 0) {
      Alert.alert("At least one bucket required", "Please keep at least one bucket selected.");
      return;
    }

    setBuckets(next);
    AsyncStorage.setItem("subscribed_buckets", JSON.stringify(next)).catch(() => {});
  }

  async function togglePush(enabled: boolean) {
    if (enabled) {
      const token = await registerForPushNotifications();
      if (!token) {
        Alert.alert(
          "Permission denied",
          "Enable notifications in your device Settings > PricePulse."
        );
        return;
      }
      await AsyncStorage.setItem("push_token", token);
      if (email) {
        await updatePushToken(email, token);
      }
      setPushEnabled(true);
    } else {
      await AsyncStorage.removeItem("push_token");
      setPushEnabled(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Settings</Text>

      {/* Account */}
      <Text style={styles.sectionLabel}>Account</Text>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>Email</Text>
        <Text style={styles.cardValue}>{email ?? "Not subscribed yet"}</Text>
      </View>

      {/* Buckets */}
      <Text style={styles.sectionLabel}>Market cap buckets</Text>
      {([1, 2, 3] as const).map((b) => {
        const selected = buckets.includes(b);
        return (
          <TouchableOpacity
            key={b}
            style={[styles.card, styles.cardRow]}
            onPress={() => toggleBucket(b)}
            activeOpacity={0.8}
          >
            <View style={styles.bucketLeft}>
              <View
                style={[styles.dot, { backgroundColor: BUCKET_COLORS[b] }]}
              />
              <Text style={styles.cardLabel}>{BUCKET_LABELS[b]}</Text>
            </View>
            <View
              style={[
                styles.checkBox,
                selected && {
                  backgroundColor: "#22C55E",
                  borderColor: "#22C55E",
                },
              ]}
            >
              {selected && <Text style={styles.checkMark}>✓</Text>}
            </View>
          </TouchableOpacity>
        );
      })}

      {/* Notifications */}
      <Text style={styles.sectionLabel}>Notifications</Text>
      <View style={[styles.card, styles.cardRow]}>
        <View>
          <Text style={styles.cardLabel}>Push notifications</Text>
          <Text style={styles.cardSubtitle}>Daily digest at 7:00 AM ET</Text>
        </View>
        <Switch
          value={pushEnabled}
          onValueChange={togglePush}
          trackColor={{ false: "#334155", true: "#22C55E88" }}
          thumbColor={pushEnabled ? "#22C55E" : "#64748B"}
        />
      </View>

      {/* About */}
      <Text style={styles.sectionLabel}>About</Text>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>PricePulse</Text>
        <Text style={styles.cardSubtitle}>
          Daily analyst price target raise intelligence.{"\n"}
          Not financial advice.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Version</Text>
        <Text style={styles.cardValue}>1.0.0</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  content: { padding: 20, paddingBottom: 48 },
  title: { color: "#F1F5F9", fontSize: 24, fontWeight: "800", marginBottom: 24 },
  sectionLabel: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 20,
  },
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
    padding: 14,
    marginBottom: 8,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardLabel: { color: "#E2E8F0", fontSize: 14, fontWeight: "600" },
  cardValue: { color: "#94A3B8", fontSize: 13, marginTop: 4 },
  cardSubtitle: { color: "#64748B", fontSize: 12, marginTop: 3, lineHeight: 17 },
  bucketLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "#475569",
    alignItems: "center",
    justifyContent: "center",
  },
  checkMark: { color: "#0F172A", fontSize: 12, fontWeight: "700" },
});
