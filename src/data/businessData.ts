export interface FulfilmentOrder {
  id: string;
  productName: string;
  variant: string;
  customerName: string;
  price: number;
  gifts: string;
  delivery: string;
  stepsDone: string[];
}

export interface InventoryItem {
  id: string;
  title: string;
  category: 'New' | 'RePick' | 'Accessory' | 'Spare Part';
  qty: number;
  cost: number;
  sellPrice: number;
  imei?: string;
}

export interface WholesaleLot {
  id: string;
  title: string;
  supplier: string;
  moq: number;
  qtyAvail: number;
  slabs: { range: string; price: number }[];
}

export interface KhataAccount {
  id: string;
  partner: string;
  limit: number;
  outstanding: number;
}

export const INITIAL_ORDERS: FulfilmentOrder[] = [
  {
    id: 'ORD-48210',
    productName: 'Google Pixel 10A',
    variant: '8GB / 128GB • Obsidian',
    customerName: 'Rohan P.',
    price: 42999,
    gifts: 'Back Cover + 9H Glass',
    delivery: 'Express ~28 min',
    stepsDone: ['accepted'],
  },
  {
    id: 'ORD-48211',
    productName: 'Moto G86 Power',
    variant: '8GB / 128GB • Blue',
    customerName: 'Meera S.',
    price: 17274,
    gifts: 'Matte Case + Glass',
    delivery: 'Store Pickup',
    stepsDone: [],
  },
];

export const INITIAL_STOCK: InventoryItem[] = [
  { id: 'INV-1', title: 'Google Pixel 10A (128GB)', category: 'New', qty: 4, cost: 39800, sellPrice: 42999, imei: '356938035643801' },
  { id: 'INV-2', title: 'Moto G86 Power (Shared Pool)', category: 'New', qty: 75, cost: 13800, sellPrice: 17274 },
  { id: 'INV-3', title: 'iPhone 13 128GB (Everyday)', category: 'RePick', qty: 1, cost: 24200, sellPrice: 27500, imei: '359900112233445' },
  { id: 'INV-4', title: 'OLED Display (iPhone 13 Comp.)', category: 'Spare Part', qty: 4, cost: 3200, sellPrice: 4900 },
  { id: 'INV-5', title: '25W USB-C PD Adapter', category: 'Accessory', qty: 28, cost: 490, sellPrice: 899 },
];

export const WHOLESALE_LOTS: WholesaleLot[] = [
  {
    id: 'WS-101',
    title: 'Moto G86 Power (Master Box)',
    supplier: 'Silvassa Telecom Dist.',
    moq: 1,
    qtyAvail: 25,
    slabs: [
      { range: '1–4 pcs', price: 14200 },
      { range: '5–9 pcs', price: 13900 },
      { range: '10+ pcs', price: 13600 },
    ],
  },
  {
    id: 'WS-102',
    title: '9H Tempered Glass (Assorted)',
    supplier: 'Vapi Accessories Hub',
    moq: 10,
    qtyAvail: 500,
    slabs: [
      { range: '10–49 pcs', price: 42 },
      { range: '50–199 pcs', price: 34 },
      { range: '200+ pcs', price: 28 },
    ],
  },
];

export const INITIAL_KHATA: KhataAccount[] = [
  { id: 'KH-1', partner: 'Silvassa Telecom Dist.', limit: 50000, outstanding: 18500 },
  { id: 'KH-2', partner: 'Vapi Accessories Hub', limit: 25000, outstanding: 6200 },
];

export const FULFILMENT_STEPS = [
  { key: 'accepted', label: 'Accept Order' },
  { key: 'stock', label: 'Confirm Stock' },
  { key: 'prepared', label: 'Prepare Device' },
  { key: 'gifts', label: 'Add Gifts' },
  { key: 'invoice', label: 'Generate Invoice' },
  { key: 'packed', label: 'Pack Order' },
  { key: 'handover', label: 'Handover' },
  { key: 'completed', label: 'Complete' },
];
