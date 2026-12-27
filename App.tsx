import React, { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BusinessColors } from './src/theme/tokens';

type BizTab = 'today' | 'stock' | 'bids' | 'trade' | 'repairs';

export default function App() {
  const [tab, setTab] = useState<BizTab>('today');
  const [caps] = useState<string[]>([
    'sell_new', 'sell_used', 'buy_used_c2b', 'buy_wholesale', 'repair_services',
  ]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View>
          <Text style={styles.wordmark}>
            cellio<Text style={{ color: BusinessColors.amber }}>.</Text> <Text style={styles.desc}>BUSINESS</Text>
          </Text>
          <Text style={styles.sub}>Authoritative Sync • Capabilities: {caps.length}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {tab === 'today' && (
          <>
            <View style={styles.card}>
              <Text style={styles.badge}>REMOTE BUSINESS OPS</Text>
              <Text style={styles.title}>Needs Attention Today</Text>
              <Text style={styles.meta}>Confirm B2C reservations, reply to blind C2B requests, track B2B POs, and update active repairs — all backed by cellio-backend.</Text>
            </View>
            <View style={styles.grid}>
              <View style={styles.kpi}><Text style={styles.kpiLabel}>B2C Holds</Text><Text style={styles.kpiVal}>Live API</Text></View>
              <View style={styles.kpi}><Text style={styles.kpiLabel}>C2B Bids</Text><Text style={styles.kpiVal}>KYB Gated</Text></View>
              <View style={styles.kpi}><Text style={styles.kpiLabel}>B2B Slabs</Text><Text style={styles.kpiVal}>Server Auth</Text></View>
              <View style={styles.kpi}><Text style={styles.kpiLabel}>Repairs</Text><Text style={styles.kpiVal}>1-Deduct</Text></View>
            </View>
          </>
        )}

        {tab === 'stock' && (
          <View style={styles.card}>
            <Text style={styles.title}>Inventory & IMEI Quick Update</Text>
            <Text style={styles.meta}>Reads /api/v1/inventory with role-scoped purchase cost protection. Public listings never expose full IMEI or margins.</Text>
          </View>
        )}

        {tab === 'bids' && (
          <View style={styles.card}>
            <Text style={styles.title}>C2B Blind Bidding Inbox</Text>
            <Text style={styles.meta}>KYB-verified shops only. Backend blocks phone numbers, WhatsApp & emails inside bid notes.</Text>
          </View>
        )}

        {tab === 'trade' && (
          <View style={styles.card}>
            <Text style={styles.title}>B2B Wholesale, RFQs & Goods Receipt</Text>
            <Text style={styles.meta}>Quantity slab totals are computed server-side by cellio-backend. GRN receipt increments retail stock atomically.</Text>
          </View>
        )}

        {tab === 'repairs' && (
          <View style={styles.card}>
            <Text style={styles.title}>Technician Job Queue & Parts</Text>
            <Text style={styles.meta}>Masked IVR leads, single-deduct spare parts, duplicate-invoice guard, and water-damage 0-day warranty default.</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        {(['today', 'stock', 'bids', 'trade', 'repairs'] as BizTab[]).map((t) => (
          <TouchableOpacity key={t} style={styles.navItem} onPress={() => setTab(t)}>
            <Text style={[styles.navText, tab === t && styles.navActive]}>{t.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BusinessColors.bg },
  header: { backgroundColor: BusinessColors.navy, padding: 16 },
  wordmark: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  desc: { fontSize: 11, fontWeight: '700', color: BusinessColors.amber, letterSpacing: 1.4 },
  sub: { fontSize: 11, color: '#CBD5E1', marginTop: 2 },
  body: { padding: 16, gap: 12 },
  card: { backgroundColor: BusinessColors.surface, borderRadius: 14, borderWidth: 1, borderColor: BusinessColors.border, padding: 16, gap: 6 },
  badge: { fontSize: 10, fontWeight: '800', color: BusinessColors.blue, letterSpacing: 0.8 },
  title: { fontSize: 17, fontWeight: '800', color: BusinessColors.ink },
  meta: { fontSize: 13, color: BusinessColors.muted, lineHeight: 19 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpi: { width: '48%', backgroundColor: BusinessColors.surface, borderRadius: 14, borderWidth: 1, borderColor: BusinessColors.border, padding: 14 },
  kpiLabel: { fontSize: 11, color: BusinessColors.muted, fontWeight: '600' },
  kpiVal: { fontSize: 16, color: BusinessColors.blueDeep, fontWeight: '800', marginTop: 4 },
  bottomNav: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: BusinessColors.surface, borderTopWidth: 1, borderTopColor: BusinessColors.border, paddingVertical: 12 },
  navItem: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  navText: { fontSize: 10, fontWeight: '700', color: BusinessColors.muted },
  navActive: { color: BusinessColors.blue, fontWeight: '800' },
});
