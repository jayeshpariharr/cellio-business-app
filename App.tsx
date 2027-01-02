import React, { useEffect, useState } from 'react';
import {
  SafeAreaView, View, Text, ScrollView, Image, TouchableOpacity, StyleSheet, StatusBar,
} from 'react-native';
import { INITIAL_ORDERS, INITIAL_STOCK, WHOLESALE_LOTS, INITIAL_KHATA, FULFILMENT_STEPS } from './src/data/businessData';
import { BusinessApi, loadBizState, saveBizState } from './src/api/client';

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

type AccessoryItem = {
  id: string;
  skuCode: string;
  title: string;
  category: string;
  compatibility: string;
  qty: number;
  lowStockThreshold: number;
  sellPrice: number;
  cost: number;
};

type WholesaleCartItem = {
  lotId: string;
  title: string;
  qty: number;
  unitPrice: number;
};

const INITIAL_ACCESSORIES: AccessoryItem[] = [
  { id: 'acc-gan65', skuCode: 'ACC-GAN65', title: '65W GaN Fast Charger (Demo)', category: 'Chargers', compatibility: 'Universal USB-C', qty: 18, lowStockThreshold: 5, sellPrice: 1899, cost: 1150 },
  { id: 'acc-case-ip16', skuCode: 'ACC-CASE-IP16', title: 'Clear TPU Case iPhone 16 (Demo)', category: 'Covers & Cases', compatibility: 'Apple iPhone 16', qty: 4, lowStockThreshold: 5, sellPrice: 399, cost: 120 },
];

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
type BizTab = 'today' | 'orders' | 'stock' | 'trade' | 'more';

export default function App() {
  const [tab, setTab] = useState<BizTab>('today');
  const [role, setRole] = useState<'Owner' | 'Technician'>('Owner');
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [stock, setStock] = useState(INITIAL_STOCK);
  const [accessories, setAccessories] = useState<AccessoryItem[]>(INITIAL_ACCESSORIES);
  const [khata, setKhata] = useState(INITIAL_KHATA);
  const [cart, setCart] = useState<WholesaleCartItem[]>([]);
  const [poHistory, setPoHistory] = useState<{ id: string; summary: string; total: number; mode: string }[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    loadBizState<any>().then((saved) => {
      if (!saved) return;
      if (Array.isArray(saved.orders)) setOrders(saved.orders);
      if (Array.isArray(saved.stock)) setStock(saved.stock);
      if (Array.isArray(saved.accessories)) setAccessories(saved.accessories);
      if (Array.isArray(saved.khata)) setKhata(saved.khata);
      if (Array.isArray(saved.cart)) setCart(saved.cart);
      if (Array.isArray(saved.poHistory)) setPoHistory(saved.poHistory);
    });
  }, []);

  const persistAll = (next: Partial<{ orders: any; stock: any; accessories: any; khata: any; cart: any; poHistory: any }>) => {
    const merged = {
      orders: next.orders ?? orders,
      stock: next.stock ?? stock,
      accessories: next.accessories ?? accessories,
      khata: next.khata ?? khata,
      cart: next.cart ?? cart,
      poHistory: next.poHistory ?? poHistory,
    };
    saveBizState(merged).catch(() => {});
  };

  // Strict sequential 8-step fulfilment guard (fixes premature handover before accept/pack/invoice)
  const toggleStep = (orderId: string, stepKey: string, stepIdx: number) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.stepsDone.includes(stepKey)) return;

    const priorKeys = FULFILMENT_STEPS.slice(0, stepIdx).map((s) => s.key);
    const missingPrior = priorKeys.find((k) => !target.stepsDone.includes(k));
    if (missingPrior) {
      const missingLabel = FULFILMENT_STEPS.find((s) => s.key === missingPrior)?.label || missingPrior;
      setFeedback(`Blocked: complete "${missingLabel}" before "${FULFILMENT_STEPS[stepIdx].label}". Handover cannot skip steps.`);
      return;
    }

    const updated = orders.map((o) => (o.id === orderId ? { ...o, stepsDone: [...o.stepsDone, stepKey] } : o));
    setOrders(updated);
    persistAll({ orders: updated });
    setFeedback(`Completed step ${stepIdx + 1}/8: ${FULFILMENT_STEPS[stepIdx].label}.`);
    BusinessApi.transitionOrder(orderId, stepKey).catch(() => {});
  };

  const adjustQty = (id: string, delta: number) => {
    const updated = stock.map((s) => (s.id === id ? { ...s, qty: Math.max(0, s.qty + delta) } : s));
    setStock(updated);
    persistAll({ stock: updated });
  };

  const adjustAccessory = (id: string, delta: number, label: string) => {
    const updated = accessories.map((a) => (a.id === id ? { ...a, qty: Math.max(0, a.qty + delta) } : a));
    setAccessories(updated);
    persistAll({ accessories: updated });
    setFeedback(`${label}: updated non-serialized quantity (walk-in POS commission: ₹0).`);
  };

  const addLotToCart = (lot: (typeof WHOLESALE_LOTS)[number]) => {
    const unitPrice = lot.slabs[0]?.price || 0;
    const minQty = Math.max(1, lot.moq || 1);
    const existing = cart.find((c) => c.lotId === lot.id);
    const updated = existing
      ? cart.map((c) => (c.lotId === lot.id ? { ...c, qty: c.qty + 1 } : c))
      : [...cart, { lotId: lot.id, title: lot.title, qty: minQty, unitPrice }];
    setCart(updated);
    persistAll({ cart: updated });
    setFeedback(`Added ${lot.title} to wholesale cart (MOQ ${minQty}).`);
  };

  const checkoutWholesaleCart = async () => {
    if (cart.length === 0) return;
    const total = cart.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
    const summary = cart.map((i) => `${i.title} ×${i.qty}`).join(', ');
    let mode = 'DEMO_OFFLINE';
    try {
      for (const item of cart) {
        await BusinessApi.placeWholesaleOrder(item.lotId, item.qty);
      }
      mode = 'LIVE_BACKEND';
    } catch {
      mode = 'DEMO_OFFLINE';
    }
    const nextHistory = [{ id: `PO-${Math.floor(1000 + Math.random() * 8999)}`, summary, total, mode }, ...poHistory];
    setPoHistory(nextHistory);
    setCart([]);
    persistAll({ cart: [], poHistory: nextHistory });
    setFeedback(`Wholesale PO recorded (${mode}): ${inr(total)}.`);
  };

  const postKhata = (id: string, type: 'debit' | 'payment', amt: number) => {
    const updated = khata.map((k) => {
      if (k.id !== id) return k;
      if (type === 'debit' && k.outstanding + amt > k.limit) return k;
      return { ...k, outstanding: type === 'debit' ? k.outstanding + amt : Math.max(0, k.outstanding - amt) };
    });
    setKhata(updated);
    persistAll({ khata: updated });
  };

  const lowStockCount = accessories.filter((a) => a.qty <= a.lowStockThreshold).length;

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

      {feedback && (
        <TouchableOpacity style={styles.feedbackBar} onPress={() => setFeedback(null)}>
          <Text style={styles.feedbackText}>{feedback}</Text>
        </TouchableOpacity>
      )}

      <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
        {tab === 'today' && (
          <View style={{ gap: 12 }}>
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}><Text style={styles.kpiLabel}>Buy Now Orders</Text><Text style={[styles.kpiVal, { color: COLORS.blue }]}>{orders.length}</Text></View>
              <View style={styles.kpiCard}><Text style={styles.kpiLabel}>Shared Stock Units</Text><Text style={styles.kpiVal}>{stock.reduce((a, b) => a + b.qty, 0)}</Text></View>
              <View style={styles.kpiCard}><Text style={styles.kpiLabel}>Accessory Low-Stock</Text><Text style={[styles.kpiVal, { color: lowStockCount > 0 ? COLORS.danger : COLORS.success }]}>{lowStockCount}</Text></View>
              <View style={styles.kpiCard}><Text style={styles.kpiLabel}>Wholesale Cart</Text><Text style={styles.kpiVal}>{cart.reduce((s, i) => s + i.qty, 0)}</Text></View>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Unified Cellio Business OS (Persisted)</Text>
              <Text style={styles.muted}>Orders enforce strict sequential 8-step fulfilment. Accessories use quantity-based SKU tracking (no IMEI). Offline changes persist locally via SecureStore.</Text>
            </View>
          </View>
        )}

        {tab === 'orders' && (
          <View style={{ gap: 12 }}>
            <Text style={styles.sectionTitle}>Buy Now Fulfilment (Sequential 8 Steps)</Text>
            {orders.map((o) => {
              const nextStepIdx = FULFILMENT_STEPS.findIndex((st) => !o.stepsDone.includes(st.key));
              return (
                <View key={o.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.orderId}>{o.id}</Text>
                    <Text style={styles.stepCount}>{o.stepsDone.length}/8 done</Text>
                  </View>
                  <Text style={styles.cardTitle}>{o.productName} ({o.variant})</Text>
                  <Text style={styles.muted}>{o.customerName} • Doorstep delivery • Gift: {o.gifts}</Text>
                  <Text style={styles.price}>{inr(o.price)}</Text>
                  {nextStepIdx >= 0 && (
                    <Text style={{ fontSize: 11, color: COLORS.blue, fontWeight: '700' }}>
                      Next required: {nextStepIdx + 1}. {FULFILMENT_STEPS[nextStepIdx].label}
                    </Text>
                  )}
                  <View style={styles.stepsWrap}>
                    {FULFILMENT_STEPS.map((st, idx) => {
                      const done = o.stepsDone.includes(st.key);
                      const isNext = idx === nextStepIdx;
                      const locked = !done && !isNext;
                      return (
                        <TouchableOpacity
                          key={st.key}
                          style={[styles.stepBtn, done && styles.stepBtnDone, isNext && styles.stepBtnNext, locked && styles.stepBtnLocked]}
                          onPress={() => toggleStep(o.id, st.key, idx)}
                        >
                          <Text style={[styles.stepText, done && { color: COLORS.success }, locked && { color: COLORS.muted }]}>
                            {done ? '✓ ' : locked ? '🔒 ' : `${idx + 1}. `}{st.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {tab === 'stock' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.sectionTitle}>Phone Inventory (Serialized / Shared Pool)</Text>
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

            <Text style={[styles.sectionTitle, { marginTop: 8 }]}>Accessories Inventory (Non-IMEI Quantity)</Text>
            {accessories.map((a) => {
              const isLow = a.qty <= a.lowStockThreshold;
              return (
                <View key={a.id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={isLow ? styles.dangerBadge : styles.catBadge}>{isLow ? 'LOW STOCK' : a.category}</Text>
                    <Text style={styles.orderId}>Qty: {a.qty}</Text>
                  </View>
                  <Text style={styles.cardTitle}>{a.title}</Text>
                  <Text style={styles.muted}>SKU: {a.skuCode} • {a.compatibility} • Quantity tracking</Text>
                  <Text style={styles.muted}>
                    Sell: {inr(a.sellPrice)}{role === 'Owner' ? ` • Cost: ${inr(a.cost)} (private)` : ' • Cost hidden for Technician'}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                    <TouchableOpacity style={styles.smallBtn} onPress={() => adjustAccessory(a.id, -1, 'POS Sale')}>
                      <Text style={styles.smallBtnText}>−1 POS (₹0 fee)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.smallBtn, { backgroundColor: COLORS.softBlue }]} onPress={() => adjustAccessory(a.id, 1, 'Restock')}>
                      <Text style={[styles.smallBtnText, { color: COLORS.blue }]}>+1 Restock</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {tab === 'trade' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.sectionTitle}>Buy Wholesale (Quantity Slabs &amp; Cart)</Text>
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
                <TouchableOpacity style={[styles.primaryBtn, { marginTop: 8 }]} onPress={() => addLotToCart(w)}>
                  <Text style={styles.primaryBtnText}>Add MOQ {w.moq} to Cart</Text>
                </TouchableOpacity>
              </View>
            ))}

            {cart.length > 0 && (
              <View style={[styles.card, { borderColor: COLORS.blue, borderWidth: 1.5 }]}>
                <Text style={styles.cardTitle}>Wholesale Cart ({cart.length} line{cart.length > 1 ? 's' : ''})</Text>
                {cart.map((item) => (
                  <Text key={item.lotId} style={styles.muted}>
                    {item.title} ×{item.qty} = {inr(item.qty * item.unitPrice)}
                  </Text>
                ))}
                <Text style={styles.price}>Total: {inr(cart.reduce((s, i) => s + i.qty * i.unitPrice, 0))}</Text>
                <TouchableOpacity style={styles.primaryBtn} onPress={checkoutWholesaleCart}>
                  <Text style={styles.primaryBtnText}>Submit Wholesale PO</Text>
                </TouchableOpacity>
              </View>
            )}

            {poHistory.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Recent Wholesale POs</Text>
                {poHistory.map((po) => (
                  <Text key={po.id} style={styles.muted}>{po.id} ({po.mode}): {po.summary} — {inr(po.total)}</Text>
                ))}
              </View>
            )}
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
  feedbackBar: { backgroundColor: COLORS.softAmber, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#FCD34D' },
  feedbackText: { color: '#78350F', fontSize: 12, fontWeight: '700' },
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
  stepBtnNext: { backgroundColor: COLORS.softBlue, borderColor: COLORS.blue },
  stepBtnLocked: { opacity: 0.6 },
  stepText: { fontSize: 11, fontWeight: '700', color: COLORS.text },
  catBadge: { fontSize: 10, fontWeight: '800', color: COLORS.blue, backgroundColor: COLORS.softBlue, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  dangerBadge: { fontSize: 10, fontWeight: '800', color: COLORS.danger, backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  smallBtn: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  smallBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.text },
  primaryBtn: { backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 11, alignItems: 'center', marginTop: 6 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  slabChip: { backgroundColor: COLORS.softBlue, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  slabRange: { fontSize: 10, color: COLORS.muted, fontWeight: '700' },
  slabPrice: { fontSize: 13, color: COLORS.blue, fontWeight: '800' },
  tabBar: { flexDirection: 'row', backgroundColor: COLORS.card, borderTopWidth: 1, borderTopColor: COLORS.border, paddingVertical: 8 },
  tabItem: { flex: 1, alignItems: 'center', gap: 2 },
  tabLabel: { fontSize: 10, fontWeight: '600', color: COLORS.muted },
});
