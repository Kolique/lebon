export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function tokenFromStorage(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('autodeals_token');
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenFromStorage();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_URL}/api${path}`, { ...init, headers, cache: 'no-store' });
  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(err || `HTTP ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export interface Listing {
  id: string;
  sourceSite: string;
  listingUrl: string;
  title: string;
  description: string | null;
  brand: string | null;
  model: string | null;
  version: string | null;
  year: number | null;
  km: number | null;
  price: number | null;
  fuel: string | null;
  transmission: string | null;
  hp: number | null;
  vehicleType: string | null;
  doors: number | null;
  seats: number | null;
  color: string | null;
  city: string | null;
  postalCode: string | null;
  sellerType: string | null;
  firstOwner: boolean | null;
  serviceHistory: boolean | null;
  critairClass: string | null;
  equipment: string[] | null;
  images: string[] | null;
  postedAt: string | null;
  dealScore: number | null;
  dealCategory: 'excellent' | 'good' | 'fair' | 'overpriced' | null;
  marketPriceEstimate: number | null;
  pros: string[] | null;
  cons: string[] | null;
}

export interface SavedSearch {
  id: string;
  userId: string;
  name: string;
  brand: string | null;
  model: string | null;
  yearMin: number | null;
  yearMax: number | null;
  kmMax: number | null;
  priceMin: number | null;
  priceMax: number | null;
  fuelTypes: string[] | null;
  transmission: string[] | null;
  hpMin: number | null;
  hpMax: number | null;
  vehicleTypes: string[] | null;
  city: string | null;
  postalCode: string | null;
  maxDistanceKm: number | null;
  doors: number | null;
  seats: number | null;
  color: string | null;
  firstOwnerOnly: boolean;
  serviceHistory: boolean;
  nonSmoker: boolean;
  professionalSellerOnly: boolean;
  privateSellerOnly: boolean;
  warrantyRequired: boolean;
  critairClass: string | null;
  accidentFree: boolean;
  equipment: string[] | null;
  alertActive: boolean;
  alertChannels: string[];
  alertMinScore: string;
  alertMaxPrice: number | null;
  alertMaxAgeMinutes: number | null;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  searchId: string | null;
  listingId: string | null;
  channel: string;
  sentAt: string;
  readAt: string | null;
}

export const formatPrice = (v: number | null | undefined): string =>
  v == null ? '—' : v.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export const formatKm = (v: number | null | undefined): string =>
  v == null ? '—' : `${v.toLocaleString('fr-FR')} km`;
