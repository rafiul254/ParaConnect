// ─── Unit tests for the demo AI layer (vitest) ───────────────────────────────
import { describe, it, expect } from 'vitest';
import {
  classifyIssue, wasteGuide, assistantReply, buildComplaint, weeklyDigest,
} from '../lib/ai-mock';
import { distanceM, toBnDigits, timeAgo } from '../lib/utils';
import { reportIssueSchema } from '../lib/validators';

describe('classifyIssue', () => {
  it('detects a road pothole from Bangla keywords', () => {
    const r = classifyIssue({ description: 'রাস্তায় বড় গর্ত হয়েছে, পানি জমছে' });
    expect(r.category).toBe('road');
    expect(r.severity).toBe('high');
  });

  it('detects a blocked drain', () => {
    const r = classifyIssue({ description: 'ড্রেন বন্ধ হয়ে পানি জমছে' });
    expect(r.category).toBe('drain');
  });

  it('detects a broken streetlight', () => {
    const r = classifyIssue({ description: 'রাস্তার বাতি ভাঙা, গলি অন্ধকার' });
    expect(r.category).toBe('streetlight');
  });

  it('defaults to other with medium severity', () => {
    const r = classifyIssue({ description: 'কিছু একটা সমস্যা' });
    expect(r.category).toBe('other');
    expect(r.severity).toBe('medium');
  });
});

describe('wasteGuide', () => {
  it('identifies plastic bottles', () => {
    const r = wasteGuide({ text: 'প্লাস্টিক বোতল' });
    expect(r.type).toBe('plastic');
    expect(r.disposalBn).toContain('নীল ব্যাগ');
  });

  it('identifies e-waste', () => {
    const r = wasteGuide({ text: 'ভাঙা ফোনের ব্যাটারি' });
    expect(r.type).toBe('ewaste');
  });

  it('returns null type when unknown', () => {
    const r = wasteGuide({ text: 'xyzzy unknown thing' });
    expect(r.type).toBeNull();
  });
});

describe('buildComplaint', () => {
  it('addresses the right authority per category', () => {
    const c = buildComplaint({
      category: 'water', titleBn: 'পানির সমস্যা', titleEn: 'Water problem',
      descBn: 'পাইপ ফেটেছে', descEn: 'Pipe burst', address: '৩ নম্বর গলি', date: '৫ ডিসেম্বর ২০২৬',
    });
    expect(c.authorityBn).toContain('ওয়াসা');
    expect(c.bn).toContain('পাইপ ফেটেছে');
    expect(c.en).toContain('Pipe burst');
  });
});

describe('assistantReply', () => {
  const ctx = {
    openCount: 12, criticalCount: 3,
    topIssues: [{ title: 'গর্ত', titleEn: 'Pothole' }],
    nextPickup: 'সোমবার', nextPickupEn: 'Monday',
    activeAlerts: [],
  };

  it('answers pickup questions', () => {
    const r = assistantReply({ message: 'বর্জ্য সংগ্রহ কখন?', lang: 'bn', context: ctx });
    expect(r.reply).toContain('সোমবার');
  });

  it('summarises open issues', () => {
    const r = assistantReply({ message: 'পাড়ায় কী কী সমস্যা খোলা আছে?', lang: 'bn', context: ctx });
    expect(r.reply).toContain('12');
  });
});

describe('weeklyDigest', () => {
  it('produces a Bangla digest with stats', () => {
    const text = weeklyDigest({
      resolvedCount: 5, openCritical: [], upcomingDrives: [],
      topHelpers: [{ name: 'রহিম', nameEn: 'Rahim', points: 120 }],
      wasteKg: 100, trees: 10,
    }, 'bn');
    expect(text).toContain('৫');
    expect(text).toContain('রহিম');
  });
});

describe('utils', () => {
  it('converts digits to Bangla', () => {
    expect(toBnDigits(123)).toBe('১২৩');
  });

  it('computes distance between two points', () => {
    expect(distanceM(23.8223, 90.3654, 23.8223, 90.3654)).toBe(0);
    const d = distanceM(23.8223, 90.3654, 23.8323, 90.3654);
    expect(d).toBeGreaterThan(1000);
    expect(d).toBeLessThan(1200);
  });

  it('formats relative time', () => {
    expect(timeAgo(new Date().toISOString(), 'en')).toBe('Just now');
  });
});

describe('validators', () => {
  it('rejects a report with a too-short title', () => {
    const r = reportIssueSchema.safeParse({
      title: 'ab', description: 'long enough description', category: 'road',
      severity: 'low', lat: 23.8, lng: 90.3, address: 'Lane 1',
    });
    expect(r.success).toBe(false);
  });

  it('accepts a valid report', () => {
    const r = reportIssueSchema.safeParse({
      title: 'Broken road', description: 'A big pothole here', category: 'road',
      severity: 'high', lat: 23.8, lng: 90.3, address: 'Lane 1',
    });
    expect(r.success).toBe(true);
  });
});
