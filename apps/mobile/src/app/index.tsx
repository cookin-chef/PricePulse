import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import type { PTRaise } from '@pricepulse/shared';
import { CATEGORIES } from '@pricepulse/shared';
import RaiseCard from '@/components/RaiseCard';
import { fetchRaises } from '@/lib/api';
import {
  getCachedRaises,
  setCachedRaises,
  getInterests,
  isFirstVisit,
  markVisited,
} from '@/lib/storage';

const NAVY = '#0F172A';
const GREEN = '#22C55E';

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function FeedScreen() {
  const insets = useSafeAreaInsets();
  const [raises, setRaises] = useState<PTRaise[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = todayStr();

  const loadData = useCallback(
    async (forceRefresh = false) => {
      setError(null);

      if (!forceRefresh) {
        const cached = await getCachedRaises(today);
        if (cached) {
          setRaises(cached);
          setLoading(false);
          return;
        }
      }

      try {
        const data = await fetchRaises(today);
        setRaises(data);
        await setCachedRaises(today, data);
      } catch {
        setError('Could not load upgrades. Check your connection.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [today],
  );

  useEffect(() => {
    (async () => {
      // Check first visit → show onboarding
      const first = await isFirstVisit();
      if (first) {
        await markVisited();
        router.push('/onboarding');
      } else {
        const saved = await getInterests();
        setInterests(saved);
      }
      await loadData();
    })();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData(true);
  };

  const filtered =
    interests.length === 0
      ? raises
      : raises.filter((r) => r.tags.some((t) => interests.includes(t)));

  const dateLabel = new Date(today + 'T12:00:00Z').toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const activeCategories = interests
    .map((id) => CATEGORIES.find((c) => c.id === id))
    .filter(Boolean);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={GREEN} size="large" />
      </View>
    );
  }

  return (
    <FlatList
      data={filtered}
      keyExtractor={(r) => `${r.ticker}-${r.firm}`}
      contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={GREEN}
          colors={[GREEN]}
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>Today&apos;s Upgrades</Text>
              <Text style={styles.date}>{dateLabel}</Text>
            </View>
            <TouchableOpacity
              style={styles.archiveBtn}
              onPress={() => router.push('/archive')}
            >
              <Text style={styles.archiveBtnText}>Archive</Text>
            </TouchableOpacity>
          </View>

          {/* Active interest filters */}
          {activeCategories.length > 0 && (
            <View style={styles.chipRow}>
              {activeCategories.map((cat) =>
                cat ? (
                  <View key={cat.id} style={styles.chip}>
                    <Text style={styles.chipText}>
                      {cat.icon} {cat.label}
                    </Text>
                  </View>
                ) : null,
              )}
            </View>
          )}

          {!loading && filtered.length > 0 && (
            <Text style={styles.count}>
              {filtered.length} upgrade{filtered.length !== 1 ? 's' : ''}
            </Text>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📊</Text>
          <Text style={styles.emptyTitle}>
            {error ?? (interests.length > 0 ? 'No upgrades in your sectors' : 'No upgrades today')}
          </Text>
          <Text style={styles.emptySubtitle}>
            {error
              ? 'Pull to refresh and try again.'
              : 'Check back after 5:30 AM PST on trading days.'}
          </Text>
        </View>
      }
      renderItem={({ item }) => <RaiseCard raise={item} />}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: NAVY },
  list: { padding: 16, backgroundColor: NAVY, minHeight: '100%' },
  header: { marginBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '700' },
  date: { color: 'rgba(255,255,255,0.4)', fontSize: 13, marginTop: 2 },
  archiveBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  archiveBtnText: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontWeight: '500' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: {
    backgroundColor: 'rgba(34,197,94,0.15)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  chipText: { color: GREEN, fontSize: 11, fontWeight: '600' },
  count: { color: 'rgba(255,255,255,0.35)', fontSize: 12, marginTop: 10 },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 44, marginBottom: 12 },
  emptyTitle: { color: 'rgba(255,255,255,0.6)', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  emptySubtitle: { color: 'rgba(255,255,255,0.35)', fontSize: 13, marginTop: 6, textAlign: 'center', paddingHorizontal: 32 },
});
