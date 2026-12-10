import { describe, it, expect } from 'vitest';
import { dict } from '@/lib/i18n';
import { buildInitialState } from '@/lib/seed';
import { pick, numL, timeUntil } from '@/lib/utils';

const BN = /[\u0980-\u09FF]/;
// Words allowed to stay Latin inside Bangla UI strings (brands, acronyms, units, demo data)
const LATIN_OK = new Set([
  'ParaConnect', 'AI', 'DESCO', 'WASA', 'DNCC', 'DSCC', 'PDF', 'SMS', 'OK', 'EN', 'Groq', 'Gemini', 'ID', 'OSM',
  'OpenStreetMap', 'TechArenaX', 'ADARSHA', 'ParaConnect', 'Para', 'Theme', 'Season', 'Vibe', 'Coding', 'Challenge',
  'Connect', 'Communities', 'Bangla', 'English', 'Supabase', 'RLS', 'WCAG', 'Row', 'Level', 'Security',
  'Civic', 'Services', 'Local', 'Solutions', 'Environment', 'Responsible', 'Living', 'Community', 'Support', 'Collaboration',
  'Dhaka', 'Mirpur', 'Block', 'Lane', 'Email', 'Password', 'bn', 'en',
  // technology / licence names that are proper nouns
  'Next', 'TypeScript', 'Tailwind', 'CSS', 'Leaflet', 'API', 'Postgres', 'Auth', 'JPG', 'PNG', 'ODbL', 'Lucide',
  'Hind', 'Siliguri', 'Google', 'Fonts', 'contributors',
]);

describe('i18n dictionaries', () => {
  const en = dict.en as Record<string, string>;
  const bn = dict.bn as Record<string, string>;

  it('have exactly the same keys', () => {
    expect(Object.keys(bn).sort()).toEqual(Object.keys(en).sort());
  });

  it('English strings never contain Bangla letters', () => {
    const bad = Object.entries(en).filter(([, v]) => BN.test(v)).map(([k, v]) => `${k}: ${v}`);
    expect(bad).toEqual([]);
  });

  it('Bangla strings never contain stray English words', () => {
    const bad: string[] = [];
    for (const [k, v] of Object.entries(bn)) {
      const words = (v.match(/[A-Za-z]{3,}/g) ?? []).filter((w) => !LATIN_OK.has(w));
      if (words.length) bad.push(`${k}: ${words.join(', ')}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('seed data is fully bilingual', () => {
  const s = buildInitialState();
  it('issues have English address/title/description without Bangla letters', () => {
    for (const i of s.issues) {
      expect(i.addressEn, i.id).toBeTruthy();
      for (const v of [i.addressEn!, i.titleEn, i.descriptionEn]) expect(BN.test(v), `${i.id}: ${v}`).toBe(false);
    }
  });
  it('alerts, notices, events, help requests, comments, notifications have English twins', () => {
    for (const a of s.alerts) { expect(BN.test(a.titleEn + a.descriptionEn)).toBe(false); }
    for (const n of s.notices) { expect(BN.test(n.titleEn + n.bodyEn)).toBe(false); }
    for (const e of s.events) { expect(BN.test(e.titleEn + e.descriptionEn)).toBe(false); }
    for (const h of s.helpRequests) { expect(BN.test(h.titleEn + h.descriptionEn)).toBe(false); }
    for (const c of s.comments) { expect(c.bodyEn, c.id).toBeTruthy(); expect(BN.test(c.bodyEn!)).toBe(false); }
    for (const n of s.notifications) { expect(n.titleEn && n.bodyEn).toBeTruthy(); expect(BN.test(n.titleEn! + n.bodyEn!)).toBe(false); }
    for (const r of s.schedules) { expect(BN.test(r.timeWindowEn ?? 'ঁ')).toBe(false); }
  });
  it('demo alerts are active and events are upcoming right now', () => {
    expect(s.alerts.filter((a) => a.isActive && new Date(a.expiresAt) > new Date()).length).toBeGreaterThanOrEqual(2);
    expect(s.events.some((e) => new Date(e.startsAt) > new Date())).toBe(true);
  });
});

describe('language helpers', () => {
  it('pick falls back to the other language when one is missing', () => {
    expect(pick('en', 'বাংলা', 'English')).toBe('English');
    expect(pick('en', 'শুধু বাংলা', '')).toBe('শুধু বাংলা');
    expect(pick('bn', undefined, 'Only English')).toBe('Only English');
  });
  it('numL uses Bangla digits only in Bangla', () => {
    expect(numL(2026, 'bn')).toBe('২০২৬');
    expect(numL(2026, 'en')).toBe('2026');
  });
  it('timeUntil reads naturally in both languages', () => {
    const in3h = new Date(Date.now() + 3 * 3600 * 1000 + 60000).toISOString();
    expect(timeUntil(in3h, 'en')).toBe('in 3 hours');
    expect(timeUntil(in3h, 'bn')).toBe('৩ ঘণ্টা পরে');
    expect(timeUntil(new Date(Date.now() - 1000).toISOString(), 'en')).toBe('expired');
  });
});
