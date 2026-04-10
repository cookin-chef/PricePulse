import { Tabs } from "expo-router";
import { Platform } from "react-native";

// Simple SVG-free icon strings for tab bar
function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  // We use text emoji icons to avoid bundling icon sets
  const icons: Record<string, string> = {
    Home: "📈",
    Subscribe: "✉️",
    Settings: "⚙️",
  };
  return null; // icons rendered via tabBarLabel
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarStyle: {
          backgroundColor: "#0F172A",
          borderTopColor: "#1E293B",
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: "#22C55E",
        tabBarInactiveTintColor: "#475569",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        headerStyle: { backgroundColor: "#0F172A" },
        headerTintColor: "#F1F5F9",
        headerTitleStyle: { fontWeight: "700", color: "#F1F5F9" },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          tabBarLabel: "Today",
          tabBarIcon: ({ color }) => (
            // Inline SVG-free icon using unicode
            <TabIcon label="Home" focused={color === "#22C55E"} />
          ),
        }}
      />
      <Tabs.Screen
        name="subscribe"
        options={{
          title: "Subscribe",
          tabBarLabel: "Subscribe",
          tabBarIcon: () => null,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarLabel: "Settings",
          tabBarIcon: () => null,
        }}
      />
    </Tabs>
  );
}
