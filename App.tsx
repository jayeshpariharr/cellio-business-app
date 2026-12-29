import React, { useState } from 'react';
import {
  SafeAreaView, View, Text, ScrollView, Image, TouchableOpacity, StyleSheet, StatusBar,
} from 'react-native';
import { INITIAL_ORDERS, INITIAL_STOCK, WHOLESALE_LOTS, INITIAL_KHATA, FULFILMENT_STEPS } from './src/data/businessData';

const COLORS = {
  blue: '#1458DD',
  amber: '#FFB800',
  navy: '#15243B',
  softBlue: '#EFF5FF',
  softAmber: '#FFF3D1',
  bg: '#F8FAFD',
  card: '#FFFFFF',
  text: '#172033',
  muted: '#64748B',
  border: '#E2E8F0',
  success: '#16865B',
  danger: '#C93636',
};

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
type BizTab = 'today' | 'orders' | 'stock' | 'trade' | 'more';

export default function App() {
  const [tab, setTab] = useState<BizTab>('today');
  const [role, setRole] = useState<'Owner' | 'Technician'>('Owner');
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [stock, setStock] = useState(INITIAL_STOCK);
  const [khata, setKhata] = useState(INITIAL_KHATA);

  const toggleStep = (orderId: string, stepKey: string) => {
    setOrders(orders.map((o) => {
      if (o.id !== orderId || o.stepsDone.includes(stepKey)) return o;
      return { ...o, stepsDone: [...o.stepsDone, stepKey] };
    }));
  };

  const adjustQty = (id: string, delta: number) => {
    setStock(stock.map((s) => (s.id === id ? { ...s, qty: Math.max(0, s.qty + delta) } : s)));
  };

  const postKhata = (id: string, type: 'debit' | 'payment', amt: number) => {
    setKhata(khata.map((k) => {
      if (k.id !== id) return k;
      if (type === 'debit' && k.outstanding + amt > k.limit) return k;
      return { ...k, outstanding: type === 'debit' ? k.outstanding + amt : Math.max(0, k.outstanding - amt) };
    }));
  };

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.navy} />

      <View style={styles.header}>
        <View style={styles.logoPlate}>
          <Image source={require('./assets/Cellio_Business_Logo_Transparent.png')} style={styles.logo} resizeMode="contain" />
        </View>
        <TouchableOpacity style={styles.rolePill} onPress={() => setRole(role === 'Owner' ? 'Technician' : 'Owner')}>
          <Text style={styles.roleText}>Role: {role}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
        {tab === 'today' && (
          <View style={{ gap: 12 }}>
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}><Text style={styles.kpiLabel}>Buy Now Orders</Text><Text style={[styles.kpiVal, { color: COLORS.blue }]}>{orders.length}</Text></View>
              <View style={styles.kpiCard}><Text style={styles.kpiLabel}>Shared Stock Units</Text><Text style={styles.kpiVal}>{stock.reduce((a, b) => a + b.qty, 0)}</Text></View>
              <View style={styles.kpiCard}><Text style={styles.kpiLabel}>Available Khata</Text><Text style={[styles.kpiVal, { color: COLORS.success }]}>{inr(khata.reduce((a, k) => a + (k.limit - k.outstanding), 0))}</Text></View>
              <View style={styles.kpiCard}><Text style={styles.kpiLabel}>Wholesale Lots</Text><Text style={styles.kpiVal}>{WHOLESALE_LOTS.length}</Text></View>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Unified Cellio Business OS</Text>
              <Text style={styles.muted}>Single app for Retailers, Wholesalers, Used Dealers &amp; Technicians. Switch Role above to verify finance privacy.</Text>
            </View>
          </View>
        )}

        {tab === 'orders' && (
          <View style={{ gap: 12 }}>
            <Text style={styles.sectionTitle}>Buy Now Fulfilment (8 Steps)</Text>
            {orders.map((o) => (
              <View key={o.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.orderId}>{o.id}</Text>
                  <Text style={styles.stepCount}>{o.stepsDone.length}/8 done</Text>
                </View>
                <Text style={styles.cardTitle}>{o.productName} ({o.variant})</Text>
                <Text style={styles.muted}>{o.customerName} • {o.delivery} • Gift: {o.gifts}</Text>
                <Text style={styles.price}>{inr(o.price)}</Text>
                <View style={styles.stepsWrap}>
                  {FULFILMENT_STEPS.map((st, idx) => {
                    const done = o.stepsDone.includes(st.key);
                    return (
                      <TouchableOpacity key={st.key} style={[styles.stepBtn, done && styles.stepBtnDone]} onPress={() => toggleStep(o.id, st.key)}>
                        <Text style={[styles.stepText, done && { color: COLORS.success }]}>{done ? '✓ ' : `${idx + 1}. `}{st.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === 'stock' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.sectionTitle}>Inventory Pool</Text>
            {stock.map((s) => (
              <View key={s.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.catBadge}>{s.category}</Text>
                  <Text style={styles.orderId}>Qty: {s.qty}</Text>
                </View>
                <Text style={styles.cardTitle}>{s.title}</Text>
                <Text style={styles.muted}>Sell: {inr(s.sellPrice)}{role === 'Owner' ? ` • Cost: ${inr(s.cost)} (private)` : ' • Cost hidden for Technician'}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                  <TouchableOpacity style={styles.smallBtn} onPress={() => adjustQty(s.id, -1)}><Text style={styles.smallBtnText}>−1</Text></TouchableOpacity>
                  <TouchableOpacity style={[styles.smallBtn, { backgroundColor: COLORS.softBlue }]} onPress={() => adjustQty(s.id, 1)}><Text style={[styles.smallBtnText, { color: COLORS.blue }]}>+1</Text></TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === 'trade' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.sectionTitle}>Buy Wholesale (Quantity Slabs)</Text>
            {WHOLESALE_LOTS.map((w) => (
              <View key={w.id} style={styles.card}>
                <Text style={styles.cardTitle}>{w.title}</Text>
                <Text style={styles.muted}>{w.supplier} • MOQ {w.moq} • {w.qtyAvail} avail</Text>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  {w.slabs.map((sl) => (
                    <View key={sl.range} style={styles.slabChip}>
                      <Text style={styles.slabRange}>{sl.range}</Text>
                      <Text style={styles.slabPrice}>{inr(sl.price)}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === 'more' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.sectionTitle}>Digital Khata (Credit Limits)</Text>
            {khata.map((k) => {
              const avail = k.limit - k.outstanding;
              return (
                <View key={k.id} style={styles.card}>
                  <Text style={styles.cardTitle}>{k.partner}</Text>
                  <Text style={styles.muted}>Limit: {inr(k.limit)} • Used: {inr(k.outstanding)}</Text>
                  <Text style={[styles.price, { color: COLORS.success }]}>Available: {inr(avail)}</Text>
                  {role === 'Owner' ? (
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                      <TouchableOpacity style={styles.smallBtn} onPress={() => postKhata(k.id, 'debit', 5000)}><Text style={styles.smallBtnText}>+₹5k Credit</Text></TouchableOpacity>
                      <TouchableOpacity style={[styles.smallBtn, { backgroundColor: '#ECFDF5' }]} onPress={() => postKhata(k.id, 'payment', 3500)}><Text style={[styles.smallBtnText, { color: COLORS.success }]}>Repay ₹3.5k</Text></TouchableOpacity>
                    </View>
                  ) : (
                    <Text style={{ fontSize: 11, color: COLORS.danger, fontWeight: '700', marginTop: 4 }}>Khata controls restricted for Technician role.</Text>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <View style={styles.tabBar}>
        {([['today', '📊', 'Today'], ['orders', '📦', 'Orders'], ['stock', '📱', 'Stock'], ['trade', '🤝', 'Trade'], ['more', '💳', 'Khata']] as const).map(([k, ic, lbl]) => (
          <TouchableOpacity key={k} style={styles.tabItem} onPress={() => setTab(k)}>
            <Text style={{ fontSize: 18 }}>{ic}</Text>
            <Text style={[styles.tabLabel, tab === k && { color: COLORS.blue, fontWeight: '800' }]}>{lbl}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: COLORS.navy },
  logoPlate: { backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  logo: { width: 120, height: 28 },
  rolePill: { backgroundColor: COLORS.amber, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99 },
  roleText: { color: COLORS.text, fontSize: 11, fontWeight: '800' },
  scroll: { flex: 1 },
  pad: { padding: 14, paddingBottom: 28, gap: 10 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { width: '48.5%', backgroundColor: COLORS.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border },
  kpiLabel: { fontSize: 11, fontWeight: '600', color: COLORS.muted },
  kpiVal: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: COLORS.border, gap: 4 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  muted: { fontSize: 12, color: COLORS.muted },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 12, fontWeight: '800', color: COLORS.blue },
  stepCount: { fontSize: 11, fontWeight: '700', color: COLORS.success },
  price: { fontSize: 17, fontWeight: '800', color: COLORS.text, marginTop: 2 },
  stepsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  stepBtn: { width: '48.5%', backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, borderRadius: 10, padding: 8 },
  stepBtnDone: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  stepText: { fontSize: 11, fontWeight: '700', color: COLORS.text },
  catBadge: { fontSize: 10, fontWeight: '800', color: COLORS.blue, backgroundColor: COLORS.softBlue, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  smallBtn: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  smallBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.text },
  slabChip: { backgroundColor: COLORS.softBlue, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  slabRange: { fontSize: 10, color: COLORS.muted, fontWeight: '700' },
  slabPrice: { fontSize: 13, color: COLORS.blue, fontWeight: '800' },
  tabBar: { flexDirection: 'row', backgroundColor: COLORS.card, borderTopWidth: 1, borderTopColor: COLORS.border, paddingVertical: 8 },
  tabItem: { flex: 1, alignItems: 'center', gap: 2 },
  tabLabel: { fontSize: 10, fontWeight: '600', color: COLORS.muted },
});
