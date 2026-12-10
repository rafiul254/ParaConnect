import type { Lang } from './types';

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export function toBnDigits(n: number | string): string {
  return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

/** Pick the text for the active language; falls back to the other one when a
 *  translation does not exist (e.g. text a user typed in a single language). */
export function pick(lang: Lang, bn?: string | null, en?: string | null): string {
  const primary = lang === 'bn' ? bn : en;
  if (primary && primary.trim()) return primary;
  return (lang === 'bn' ? en : bn) ?? '';
}

export function numL(n: number | string, lang: Lang): string {
  return lang === 'bn' ? toBnDigits(n) : String(n);
}

export function timeUntil(iso: string, lang: Lang): string {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return lang === 'bn' ? 'শেষ হয়েছে' : 'expired';
  const mins = Math.round(diff / 60000);
  const hours = Math.round(diff / 3600000);
  const days = Math.round(diff / 86400000);
  const num = (n: number) => numL(n, lang);
  if (mins < 60) return lang === 'bn' ? `${num(Math.max(1, mins))} মিনিট পরে` : `in ${Math.max(1, mins)} min`;
  if (hours < 24) return lang === 'bn' ? `${num(hours)} ঘণ্টা পরে` : `in ${hours} hours`;
  return lang === 'bn' ? `${num(days)} দিন পরে` : `in ${days} days`;
}

export function timeAgo(iso: string, lang: Lang): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  const num = (n: number) => (lang === 'bn' ? toBnDigits(n) : String(n));
  if (mins < 1) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  if (mins < 60) return lang === 'bn' ? `${num(mins)} মিনিট আগে` : `${num(mins)} min ago`;
  if (hours < 24) return lang === 'bn' ? `${num(hours)} ঘণ্টা আগে` : `${num(hours)} hours ago`;
  if (days === 1) return lang === 'bn' ? 'গতকাল' : 'Yesterday';
  return lang === 'bn' ? `${num(days)} দিন আগে` : `${num(days)} days ago`;
}

export function formatDate(iso: string, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      day: 'numeric', month: 'short', year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function formatDateTime(iso: string, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export function distanceM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function formatDistance(m: number, lang: Lang): string {
  const num = (n: number) => (lang === 'bn' ? toBnDigits(n) : String(n));
  if (m < 1000) return lang === 'bn' ? `${num(Math.round(m))} মি` : `${num(Math.round(m))} m`;
  return lang === 'bn' ? `${num(Number((m / 1000).toFixed(1)))} কিমি` : `${num(Number((m / 1000).toFixed(1)))} km`;
}

/** Escalation threshold for pending check-ins (demo: 2 min; production: 30 min). */
export const ESCALATION_MINUTES = 2;

export function isEscalated(updatedAt: string): boolean {
  return Date.now() - new Date(updatedAt).getTime() > ESCALATION_MINUTES * 60000;
}
