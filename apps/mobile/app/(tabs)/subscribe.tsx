/**
 * Interests screen — pick sectors to track (no email / account needed)
 */
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { INTEREST_CATEGORIES } from "@pricepulse/shared";
import type { InterestCategory } from "@pricepulse/shared";
import { registerForPushNotifications } from "@/lib/notifications";

const INTERESTS_KEY = "pp_interests";

function CategoryCard({
  cat,
  selected,
  onToggle,
}: {
  cat: InterestCategory;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.card,
        selected && { borderColor: cat.color + "60", backgroundColor: cat.color + "0D" },
      ]}
      onPress={onToggle}
      activeOpacity={0.75}
    >
      {/* Icon circle */}
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: cat.color + "18", borderColor: cat.color + "30" },
        ]}
      >
        <Text style={styles.iconEmoji}>{cat.emoji}</Text>
      </View>

      {/* Label */}
      <Text
        style={[styles.cardLabel, selected && { color: "#F1F5F9" }]}
        numberOfLines={2}
      >
        {cat.label}
      </Text>

      {/* Check */}
      {selected && (
        <View style={[styles.checkBadge, { backgroundColor: cat.color }]}>
          <Text style={styles.checkMark}>✓</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function InterestsScreen() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pushEnabled, setPushEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Load saved interests
  useEffect(() => {
    async function load() {
      try {
        const stored = await AsyncStorage.getItem(INTERESTS_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as string[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSelected(new Set(parsed));
            setSaved(true);
          }
        }
        const push = await AsyncStorage.getItem("push_token");
        if (push) setPushEnabled(true);
      } catch {
        // ignore
      }
    }
    load();
  }, []);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setSaved(false);
  }

  function selectAll() {
    setSelected(new Set(INTEREST_CATEGORIES.map((c) => c.id)));
    setSaved(false);
  }

  async function togglePush(enabled: boolean) {
    if (enabled) {
      const token = await registerForPushNotifications();
      if (!token) {
        Alert.alert(
          "Permission denied",
          "Go to Settings > PricePulse to enable notifications."
        );
        return;
      }
      await AsyncStorage.setItem("push_token", token);
      setPushEnabled(true);
    } else {
      await AsyncStorage.removeItem("push_token");
      setPushEnabled(false);
    }
  }

  async function handleSave() {
    if (selected.size === 0) {
      Alert.alert("Select at least one sector", "Pick what you want to track.");
      return;
    }

    setSaving(true);
    try {
      await AsyncStorage.setItem(
        INTERESTS_KEY,
        JSON.stringify(Array.from(selected))
      );
      setSaved(true);
    } catch {
      Alert.alert("Error", "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const count = selected.size;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Your Interests</Text>
        <Text style={styles.subtitle}>
          Pick the sectors you want to track. We&apos;ll filter PT raises to
          match — no account needed.
        </Text>
      </View>

      {/* Select all + count */}
      <View style={styles.countRow}>
        <Text style={styles.countText}>
          {count === 0 ? "None selected" : `${count} selected`}
        </Text>
        <TouchableOpacity onPress={selectAll}>
          <Text style={styles.selectAll}>Select all</Text>
        </TouchableOpacity>
      </View>

      {/* Category grid */}
      <View style={styles.grid}>
        {INTEREST_CATEGORIES.map((cat) => (
          <CategoryCard
            key={cat.id}
            cat={cat}
            selected={selected.has(cat.id)}
            onToggle={() => toggle(cat.id)}
          />
        ))}
      </View>

      {/* Push notifications toggle */}
      <View style={styles.pushRow}>
        <View style={styles.pushLeft}>
          <Text style={styles.pushLabel}>Push notifications</Text>
          <Text style={styles.pushSub}>Alert when morning digest is ready</Text>
        </View>
        <Switch
          value={pushEnabled}
          onValueChange={togglePush}
          trackColor={{ false: "#334155", true: "#22C55E66" }}
          thumbColor={pushEnabled ? "#22C55E" : "#64748B"}
        />
      </View>

      {/* Save button */}
      <TouchableOpacity
        style={[
          styles.saveButton,
          count === 0 && styles.saveButtonDisabled,
          saved && styles.saveButtonSaved,
        ]}
        onPress={handleSave}
        disabled={count === 0 || saving}
        activeOpacity={0.85}
      >
        {saving ? (
          <ActivityIndicator color="#0F172A" />
        ) : (
          <Text style={styles.saveButtonText}>
            {saved
              ? "✓ Interests saved"
              : count === 0
              ? "Pick at least one sector"
              : `Save ${count} interest${count !== 1 ? "s" : ""}`}
          </Text>
        )}
      </TouchableOpacity>

      <Text style={styles.disclaimer}>
        No account, no email, no personal data collected.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  content: { padding: 20, paddingBottom: 48 },
  header: { marginBottom: 20 },
  title: {
    color: "#F1F5F9",
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    color: "#94A3B8",
    fontSize: 14,
    lineHeight: 20,
  },
  countRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  countText: { color: "#64748B", fontSize: 13 },
  selectAll: { color: "#22C55E", fontSize: 13, fontWeight: "600" },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 24,
  },
  card: {
    width: "47%",
    backgroundColor: "#1E293B",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
    padding: 14,
    gap: 10,
    position: "relative",
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconEmoji: { fontSize: 20 },
  cardLabel: {
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  checkBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  checkMark: { color: "#0F172A", fontSize: 11, fontWeight: "700" },
  pushRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#1E293B",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
    padding: 14,
    marginBottom: 20,
  },
  pushLeft: { flex: 1 },
  pushLabel: { color: "#E2E8F0", fontSize: 14, fontWeight: "600" },
  pushSub: { color: "#64748B", fontSize: 11, marginTop: 2 },
  saveButton: {
    backgroundColor: "#22C55E",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginBottom: 12,
  },
  saveButtonDisabled: {
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#334155",
  },
  saveButtonSaved: {
    backgroundColor: "#166534",
  },
  saveButtonText: {
    color: "#0F172A",
    fontSize: 15,
    fontWeight: "700",
  },
  disclaimer: {
    color: "#475569",
    fontSize: 12,
    textAlign: "center",
  },
});
