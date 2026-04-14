import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'à l\'instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `il y a ${d} j`;
  return new Date(iso).toLocaleDateString('fr-FR');
}

export const DEAL_LABELS: Record<string, { label: string; cls: string; emoji: string }> = {
  excellent: { label: 'Excellente affaire', cls: 'badge-excellent', emoji: '🔥' },
  good: { label: 'Bonne affaire', cls: 'badge-good', emoji: '✅' },
  fair: { label: 'Correct', cls: 'badge-fair', emoji: '⚖️' },
  overpriced: { label: 'Trop cher', cls: 'badge-overpriced', emoji: '❌' },
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  gps: 'GPS',
  rear_camera: 'Caméra de recul',
  cruise_control: 'Régulateur',
  heated_seats: 'Sièges chauffants',
  panoramic_roof: 'Toit panoramique',
  apple_carplay: 'Apple CarPlay',
  android_auto: 'Android Auto',
  parking_sensors: 'Capteurs stationnement',
  bluetooth: 'Bluetooth',
  alloy_wheels: 'Jantes alu',
  leather_seats: 'Sièges cuir',
  air_conditioning: 'Climatisation',
};

export const FUEL_LABELS: Record<string, string> = {
  petrol: 'Essence', diesel: 'Diesel', hybrid: 'Hybride', electric: 'Électrique', gpl: 'GPL',
};

export const TRANSMISSION_LABELS: Record<string, string> = {
  manual: 'Manuelle', automatic: 'Automatique',
};

export const VEHICLE_TYPE_LABELS: Record<string, string> = {
  suv: 'SUV', sedan: 'Berline', hatchback: 'Citadine', break: 'Break',
  coupe: 'Coupé', cabriolet: 'Cabriolet', minivan: 'Monospace',
};

export const SOURCE_LABELS: Record<string, { name: string; cls: string }> = {
  seed: { name: 'Demo', cls: 'bg-zinc-700' },
  leboncoin: { name: 'Leboncoin', cls: 'bg-orange-600' },
  lacentrale: { name: 'La Centrale', cls: 'bg-blue-600' },
  paruvendu: { name: 'ParuVendu', cls: 'bg-green-700' },
  autoscout24: { name: 'AutoScout24', cls: 'bg-yellow-600' },
};
