import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PTRaise } from '@pricepulse/shared';
import RaiseCard from '@/components/RaiseCard';
import { fetchRaises } from '@/lib/api';
import { getCachedRaises, setCachedRaises } from '@/lib/storage';

const NAVY = '#0F172A';
const GREEN = '#22C55E';

function recentTradingDays(n: number): string[] {
  const days: string[] = [];
  const cursor = new Date();
  while (days.length < n) {
    const day = cursor.getDay();
    if (day >= 1 && day <= 5) {
      days.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return days;
}

export default function ArchiveScreen() {
  const insets = useSafeAreaInsets();
  const tradingDays = recentTradingDays(20);
  const [selectedDate, setSelectedDate] = useState(tradingDays[0]);
  const [raises, setRaises] = useState<PTRaise[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRaises = useCallback(async (date: string) => {
    setLoading(true);
    setError(null);

    const cached = await getCachedRaises(date);
    if (cached) {
      setRaises(cached);
      setLoading(false);
      return;
    }

    try {
      const data = await fetchRaises(date);
      setRaises(data);
      await setCachedRaises(date, data);
    } catch {
      setError('Failed to load data for this date.');
      setRaises([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRaises(selectedDate);
  }, [selectedDate, loadRaises]);

  return (
    <View style={{ flex: 1, backgroundColor: NAVY }}>
      {/* Horizontal date scroller */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.dateBar}
        contentContainerStyle={styles.dateBarContent}
      >
        {tradingDays.map((d) => {
          const label = new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          });
          const active = d === selectedDate;
          return (
            <TouchableOpacity
              key={d}
              onPress={() => setSelectedDate(d)}
              style={[styles.dateChip, active ? styles.dateChipActive : styles.dateChipInactive]}
            >
              <Text style={[styles.dateLabel, { color: active ? NAVY : 'rgba(255,255,255,0.55)' }]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Content */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={GREEN} />
        </View>
      ) : (
        <FlatList
          data={raises}
          keyExtractor={(r) => `${r.ticker}-${r.firm}`}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
          ListHeaderComponent={
            <Text style={styles.count}>
              {raises.length > 0
                ? `${raises.length} upgrade${raises.length !== 1 ? 's' : ''}`
                : ''}
            </Text>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📅</Text>
              <Text style={styles.emptyTitle}>
                {error ?? 'No upgrades on this date'}
              </Text>
            </View>
          }
          renderItem={({ item }) => <RaiseCard raise={item} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dateBar: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    flexGrow: 0,
  },
  dateBarContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  dateChip: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1 },
  dateChipActive: { backgroundColor: GREEN, borderColor: GREEN },
  dateChipInactive: { backgroundColor: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)' },
  dateLabel: { fontSize: 13, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, minHeight: 200 },
  count: { color: 'rgba(255,255,255,0.35)', fontSize: 12, marginBottom: 12 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 36, marginBottom: 10 },
  emptyTitle: { color: 'rgba(255,255,255,0.5)', fontSize: 15, textAlign: 'center' },
});
