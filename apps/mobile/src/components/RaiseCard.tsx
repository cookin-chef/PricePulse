import React from 'react';
import { View, Text, Linking, TouchableOpacity, StyleSheet } from 'react-native';
import type { PTRaise } from '@pricepulse/shared';
import { CATEGORIES } from '@pricepulse/shared';

const COLORS = {
  navy: '#0F172A',
  green: '#22C55E',
  greenDim: 'rgba(34,197,94,0.15)',
  card: 'rgba(255,255,255,0.05)',
  border: 'rgba(255,255,255,0.1)',
  textPrimary: '#FFFFFF',
  textMuted: 'rgba(255,255,255,0.5)',
  textDim: 'rgba(255,255,255,0.35)',
};

const BUCKET_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Sub $2B',
  2: '$2–5B',
  3: '$5–10B',
};

export default function RaiseCard({ raise }: { raise: PTRaise }) {
  const pctUp = raise.pct_change != null && raise.pct_change > 0;
  const icons = raise.tags
    .map((id) => CATEGORIES.find((c) => c.id === id)?.icon)
    .filter(Boolean)
    .slice(0, 3)
    .join(' ');

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.7}
      onPress={() => raise.source_url && Linking.openURL(raise.source_url)}
    >
      {/* Top row */}
      <View style={styles.row}>
        <View style={styles.leftCol}>
          <View style={styles.tickerRow}>
            <Text style={styles.ticker}>{raise.ticker}</Text>
            <View style={styles.bucketBadge}>
              <Text style={styles.bucketText}>{BUCKET_LABELS[raise.bucket]}</Text>
            </View>
          </View>
          <Text style={styles.company} numberOfLines={1}>
            {raise.company_name}
          </Text>
        </View>

        <View style={styles.rightCol}>
          <Text style={styles.newPt}>${raise.new_pt.toFixed(0)}</Text>
          {raise.old_pt != null && (
            <Text style={styles.oldPt}>${raise.old_pt.toFixed(0)}</Text>
          )}
          {raise.pct_change != null && (
            <Text style={[styles.pct, { color: pctUp ? COLORS.green : '#F87171' }]}>
              {pctUp ? '+' : ''}
              {raise.pct_change.toFixed(1)}%
            </Text>
          )}
        </View>
      </View>

      {/* Bottom row */}
      <View style={[styles.row, styles.bottomRow]}>
        <Text style={styles.firm} numberOfLines={1}>
          {raise.firm}
          {icons ? `  ${icons}` : ''}
        </Text>
        {raise.rating && (
          <View style={styles.ratingBadge}>
            <Text style={styles.ratingText}>{raise.rating}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  bottomRow: {
    marginTop: 10,
    alignItems: 'center',
  },
  leftCol: { flex: 1, minWidth: 0 },
  rightCol: { alignItems: 'flex-end', marginLeft: 12 },
  tickerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ticker: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.green,
    fontVariant: ['tabular-nums'],
  },
  bucketBadge: {
    backgroundColor: 'rgba(99,102,241,0.2)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  bucketText: { color: '#A5B4FC', fontSize: 10, fontWeight: '600' },
  company: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  newPt: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  oldPt: {
    color: COLORS.textDim,
    fontSize: 12,
    textDecorationLine: 'line-through',
    fontVariant: ['tabular-nums'],
  },
  pct: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  firm: {
    color: COLORS.textDim,
    fontSize: 12,
    flex: 1,
  },
  ratingBadge: {
    backgroundColor: COLORS.greenDim,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ratingText: { color: COLORS.green, fontSize: 10, fontWeight: '600' },
});
