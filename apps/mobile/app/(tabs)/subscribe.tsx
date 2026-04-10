/**
 * Subscribe screen — email input + push notification toggle
 */
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState } from "react";
import { subscribe as subscribeApi } from "@/lib/api";
import { registerForPushNotifications } from "@/lib/notifications";
import { BUCKET_LABELS } from "@pricepulse/shared";
import AsyncStorage from "@react-native-async-storage/async-storage";

const BUCKET_DESCRIPTIONS: Record<number, string> = {
  1: "Canaccord, Needham, H.C. Wainwright, B. Riley, Lake Street",
  2: "Piper Sandler, Stifel, Raymond James, Oppenheimer, William Blair",
  3: "Jefferies, TD Cowen, RBC Capital, Truist, Baird",
};

export default function SubscribeScreen() {
  const [email, setEmail] = useState("");
  const [buckets, setBuckets] = useState<number[]>([1, 2, 3]);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  function toggleBucket(b: number) {
    setBuckets((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b].sort()
    );
  }

  async function handleSubscribe() {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }
    if (buckets.length === 0) {
      Alert.alert("No buckets selected", "Please select at least one market cap bucket.");
      return;
    }

    setLoading(true);
    let pushToken: string | undefined;

    if (pushEnabled) {
      const token = await registerForPushNotifications();
      if (token) {
        pushToken = token;
        await AsyncStorage.setItem("push_token", token);
      }
    }

    try {
      const result = await subscribeApi(email, buckets, pushToken);
      if (result.success) {
        await AsyncStorage.setItem("subscribed_email", email);
        await AsyncStorage.setItem("subscribed_buckets", JSON.stringify(buckets));
        setSubscribed(true);
      } else {
        Alert.alert("Error", result.message);
      }
    } catch {
      Alert.alert("Error", "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (subscribed) {
    return (
      <View style={styles.successContainer}>
        <View style={styles.checkCircle}>
          <Text style={styles.checkMark}>✓</Text>
        </View>
        <Text style={styles.successTitle}>You're subscribed!</Text>
        <Text style={styles.successSubtitle}>
          Your first digest arrives tomorrow at{"\n"}7:00 AM ET.
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Subscribe</Text>
        <Text style={styles.subtitle}>
          Get a daily 7 AM digest of analyst price target raises.
        </Text>

        {/* Email */}
        <Text style={styles.label}>Email address</Text>
        <TextInput
          style={styles.input}
          placeholder="you@example.com"
          placeholderTextColor="#475569"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        {/* Buckets */}
        <Text style={styles.label}>Market cap buckets</Text>
        {([1, 2, 3] as const).map((b) => {
          const selected = buckets.includes(b);
          return (
            <TouchableOpacity
              key={b}
              style={[styles.bucketRow, selected && styles.bucketRowSelected]}
              onPress={() => toggleBucket(b)}
              activeOpacity={0.8}
            >
              <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                {selected && <Text style={styles.checkboxCheck}>✓</Text>}
              </View>
              <View style={styles.bucketText}>
                <Text style={styles.bucketLabel}>{BUCKET_LABELS[b]}</Text>
                <Text style={styles.bucketDesc}>{BUCKET_DESCRIPTIONS[b]}</Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Push notifications */}
        <View style={styles.pushRow}>
          <View>
            <Text style={styles.pushLabel}>Push notifications</Text>
            <Text style={styles.pushDesc}>Get notified when your digest is ready</Text>
          </View>
          <Switch
            value={pushEnabled}
            onValueChange={setPushEnabled}
            trackColor={{ false: "#334155", true: "#22C55E88" }}
            thumbColor={pushEnabled ? "#22C55E" : "#64748B"}
          />
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={[styles.button, loading && styles.buttonLoading]}
          onPress={handleSubscribe}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#0F172A" />
          ) : (
            <Text style={styles.buttonText}>Get daily PT raises →</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          Free forever. No spam. Unsubscribe anytime.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  content: { padding: 20, paddingBottom: 48 },
  title: { color: "#F1F5F9", fontSize: 24, fontWeight: "800", marginBottom: 8 },
  subtitle: { color: "#94A3B8", fontSize: 14, lineHeight: 20, marginBottom: 28 },
  label: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#1E293B",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
    color: "#F1F5F9",
    fontSize: 15,
    padding: 14,
    marginBottom: 24,
  },
  bucketRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#1E293B",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
    padding: 14,
    marginBottom: 10,
  },
  bucketRowSelected: {
    borderColor: "#22C55E44",
    backgroundColor: "#22C55E08",
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: "#475569",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxSelected: {
    backgroundColor: "#22C55E",
    borderColor: "#22C55E",
  },
  checkboxCheck: { color: "#0F172A", fontSize: 12, fontWeight: "700" },
  bucketText: { flex: 1 },
  bucketLabel: { color: "#E2E8F0", fontSize: 14, fontWeight: "600" },
  bucketDesc: { color: "#64748B", fontSize: 11, marginTop: 2, lineHeight: 16 },
  pushRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#1E293B",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
    padding: 14,
    marginBottom: 24,
    marginTop: 8,
  },
  pushLabel: { color: "#E2E8F0", fontSize: 14, fontWeight: "600" },
  pushDesc: { color: "#64748B", fontSize: 11, marginTop: 2 },
  button: {
    backgroundColor: "#22C55E",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginBottom: 14,
  },
  buttonLoading: { opacity: 0.7 },
  buttonText: { color: "#0F172A", fontSize: 15, fontWeight: "700" },
  disclaimer: { color: "#475569", fontSize: 12, textAlign: "center" },
  successContainer: {
    flex: 1,
    backgroundColor: "#0F172A",
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  checkCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#22C55E11",
    borderWidth: 1.5,
    borderColor: "#22C55E33",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  checkMark: { color: "#22C55E", fontSize: 28, fontWeight: "700" },
  successTitle: {
    color: "#F1F5F9",
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 10,
  },
  successSubtitle: {
    color: "#94A3B8",
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
  },
});
