import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { CATEGORIES } from '@pricepulse/shared';

interface Props {
  selected: string[];
  onChange: (ids: string[]) => void;
}

const COLORS = {
  green: '#22C55E',
  greenDim: 'rgba(34,197,94,0.15)',
  greenBorder: 'rgba(34,197,94,0.4)',
  card: 'rgba(255,255,255,0.05)',
  border: 'rgba(255,255,255,0.1)',
  textMuted: 'rgba(255,255,255,0.55)',
  white: '#FFFFFF',
};

export default function InterestPicker({ selected, onChange }: Props) {
  const toggle = (id: string) => {
    onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  };

  return (
    <View style={styles.grid}>
      {CATEGORIES.map((cat) => {
        const active = selected.includes(cat.id);
        return (
          <TouchableOpacity
            key={cat.id}
            onPress={() => toggle(cat.id)}
            style={[
              styles.chip,
              active
                ? { backgroundColor: COLORS.greenDim, borderColor: COLORS.greenBorder }
                : { backgroundColor: COLORS.card, borderColor: COLORS.border },
            ]}
            activeOpacity={0.7}
          >
            <Text style={styles.icon}>{cat.icon}</Text>
            <Text
              style={[styles.label, { color: active ? COLORS.green : COLORS.textMuted }]}
              numberOfLines={1}
            >
              {cat.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
    width: '47%',
  },
  icon: { fontSize: 15 },
  label: { fontSize: 12, fontWeight: '600', flex: 1 },
});
