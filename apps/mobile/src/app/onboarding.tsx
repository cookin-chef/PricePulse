import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { router } from 'expo-router';
import InterestPicker from '@/components/InterestPicker';
import { setInterests } from '@/lib/storage';

const NAVY = '#0F172A';
const GREEN = '#22C55E';

export default function OnboardingScreen() {
  const [selected, setSelected] = useState<string[]>([]);

  const handleDone = async () => {
    await setInterests(selected);
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.hero}>
          <Text style={styles.logo}>
            Price<Text style={{ color: GREEN }}>Pulse</Text>
          </Text>
          <Text style={styles.subtitle}>
            Track analyst price target upgrades on small &amp; mid-cap stocks — filtered by
            the sectors you care about.
          </Text>
        </View>

        {/* Picker */}
        <Text style={styles.sectionLabel}>Pick your sectors</Text>
        <InterestPicker selected={selected} onChange={setSelected} />

        {/* CTA */}
        <TouchableOpacity style={styles.cta} onPress={handleDone} activeOpacity={0.85}>
          <Text style={styles.ctaText}>
            {selected.length === 0
              ? 'Show all upgrades'
              : `Show ${selected.length} sector${selected.length !== 1 ? 's' : ''}`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.replace('/')} style={styles.skip}>
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: NAVY },
  scroll: { padding: 24, paddingBottom: 48 },
  hero: { alignItems: 'center', marginBottom: 32 },
  logo: { fontSize: 34, fontWeight: '800', color: '#FFFFFF', marginBottom: 10 },
  subtitle: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  sectionLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 14,
  },
  cta: {
    backgroundColor: GREEN,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 28,
  },
  ctaText: { color: NAVY, fontSize: 16, fontWeight: '700' },
  skip: { alignItems: 'center', marginTop: 14 },
  skipText: { color: 'rgba(255,255,255,0.3)', fontSize: 13 },
});
