# Cellio Business Mobile App (`cellio-business-app`)

Genuine native cross-platform Android & iOS business application built with **React Native + Expo + TypeScript** (NOT a WebView wrapper).

## Capabilities Wired to `cellio-backend` (`/api/v1`)
- Secure JWT login (`expo-secure-store`) with capability & RBAC-aware navigation.
- **Retailer & Used Dealer:** Inventory/IMEI overview, B2C reservation confirmation, C2B blind bidding inbox & RePick acquisition.
- **Wholesaler & Buyer:** Separated B2B wholesale discovery, authoritative quantity slab pricing orders, supplier confirmation & Goods Receipt (GRN).
- **Repair Technician:** Repair jobs queue, single-deduct spare parts consumption, duplicate-guarded invoicing & masked IVR leads.

## Run (Requires Internet + Expo Go / Simulator)
```bash
npm install
npx expo start
```

> **Honest Status:** Initialized & architected against `cellio-backend` `/api/v1` contracts. Native Metro/iOS/Android build is **unverified offline** because npm registry & device simulators are unavailable inside this sandbox.
