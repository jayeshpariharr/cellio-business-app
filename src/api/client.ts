import * as SecureStore from 'expo-secure-store';

const API_BASE = process.env.EXPO_PUBLIC_CELLIO_API_URL || 'http://localhost:4000/api/v1';
const TOKEN_KEY = 'cellio_business_jwt';

export async function saveToken(token: string) { await SecureStore.setItemAsync(TOKEN_KEY, token); }
export async function clearToken() { await SecureStore.deleteItemAsync(TOKEN_KEY); }

async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {}),
    },
  });
  const json = await res.json();
  if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json.data as T;
}

export const BusinessApi = {
  login: (email: string, password: string) =>
    request<{ token: string; user: any; business: any }>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  getInventory: () => request<any[]>('/inventory'),
  listC2B: () => request<any[]>('/c2b/requests'),
  submitBid: (requestId: string, amountPaise: number, note: string) =>
    request<any>(`/c2b/requests/${encodeURIComponent(requestId)}/bids`, { method: 'POST', body: JSON.stringify({ amountPaise, note }) }),
  listB2B: () => request<any[]>('/b2b/listings'),
  placeWholesaleOrder: (wholesaleListingId: string, qty: number) =>
    request<any>('/b2b/orders', { method: 'POST', body: JSON.stringify({ wholesaleListingId, qty }) }),
  receiveGoods: (orderId: string) =>
    request<any>(`/b2b/orders/${encodeURIComponent(orderId)}/receive`, { method: 'POST' }),
  consumePart: (jobId: string, partId: string, qty: number) =>
    request<any>(`/repair/jobs/${encodeURIComponent(jobId)}/parts`, { method: 'POST', body: JSON.stringify({ partId, qty }) }),
  invoiceRepair: (jobId: string) =>
    request<any>(`/repair/jobs/${encodeURIComponent(jobId)}/invoice`, { method: 'POST' }),
};
