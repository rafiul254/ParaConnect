'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogOut, RotateCcw, Star, Award, HeartHandshake, Bell } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Button, Card, SectionTitle, Badge, Avatar } from '@/components/ui';
import { formatDate } from '@/lib/utils';

interface Prefs { alerts: boolean; checkins: boolean; digest: boolean }
const PREF_KEY = 'paraconnect-prefs';

export default function ProfilePage() {
  const { state, user, t, setLang, setElderly, logout, resetDemo, num } = useStore();
  const lang = state.lang;
  const [prefs, setPrefs] = useState<Prefs>({ alerts: true, checkins: true, digest: true });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREF_KEY);
      if (raw) setPrefs(JSON.parse(raw) as Prefs);
    } catch { /* ignore */ }
  }, []);

  const savePrefs = (p: Prefs) => {
    setPrefs(p);
    try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch { /* ignore */ }
  };

  if (!user) return null;

  const badges: { label: string; earned: boolean }[] = [
    { label: lang === 'bn' ? 'সেরা সহায়তাকারী' : 'Top helper', earned: user.helperPoints >= 150 },
    { label: lang === 'bn' ? 'সহায়তাকারী' : 'Helper', earned: user.helperPoints >= 75 },
    { label: lang === 'bn' ? 'পাড়ার বন্ধু' : 'Para friend', earned: user.helperPoints >= 25 },
    { label: lang === 'bn' ? 'নতুন সদস্য' : 'New member', earned: user.helperPoints < 25 },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-stone-900">{t('profileTitle')}</h1>

      <Card className="flex items-center gap-4 p-5">
        <Avatar name={lang === 'bn' ? user.name : user.nameEn} color={user.avatarColor} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-stone-900">{lang === 'bn' ? user.name : user.nameEn}</p>
          <p className="truncate text-sm text-stone-500">{user.email}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge className="bg-brand-100 text-brand-900">{user.role === 'moderator' ? t('navModerator') : t('accountResident')}</Badge>
            <Badge className="bg-amber-100 text-amber-900"><Star size={12} aria-hidden />{num(user.helperPoints)} {t('helperPoints')}</Badge>
          </div>
          <p className="mt-1.5 text-xs text-stone-400">{t('memberSince')}: {formatDate(user.createdAt, lang)}</p>
        </div>
      </Card>

      <section>
        <SectionTitle>{t('language')}</SectionTitle>
        <Card className="flex gap-2 p-4">
          <Button variant={lang === 'bn' ? 'primary' : 'secondary'} onClick={() => setLang('bn')} className="flex-1">বাংলা</Button>
          <Button variant={lang === 'en' ? 'primary' : 'secondary'} onClick={() => setLang('en')} className="flex-1">English</Button>
        </Card>
      </section>

      <section>
        <SectionTitle>{t('elderlyMode')}</SectionTitle>
        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm font-bold text-stone-900">{t('elderlyMode')}</p>
            <p className="text-xs text-stone-500">{t('elderlyDesc')}</p>
          </div>
          <input
            type="checkbox" checked={state.elderly} onChange={(e) => setElderly(e.target.checked)}
            className="h-6 w-6 accent-brand-700" aria-label={t('elderlyMode')}
          />
        </Card>
      </section>

      <section>
        <SectionTitle>{t('badges')}</SectionTitle>
        <Card className="flex flex-wrap gap-2 p-4">
          {badges.map((b) => (
            <Badge key={b.label} className={b.earned ? 'bg-amber-100 text-amber-900' : 'bg-stone-100 text-stone-400'}>
              <Award size={12} aria-hidden />{b.label}
            </Badge>
          ))}
        </Card>
      </section>

      <section>
        <SectionTitle>
          <span className="inline-flex items-center gap-1.5"><Bell size={16} aria-hidden />{t('notifications')}</span>
        </SectionTitle>
        <Card className="divide-y divide-stone-100 p-0">
          {([
            { key: 'alerts', label: t('activeAlerts') },
            { key: 'checkins', label: t('checkinTitle') },
            { key: 'digest', label: t('digestTitle') },
          ] as const).map((row) => (
            <label key={row.key} className="flex items-center justify-between px-4 py-3">
              <span className="text-sm font-semibold text-stone-800">{row.label}</span>
              <input
                type="checkbox" checked={prefs[row.key]} onChange={(e) => savePrefs({ ...prefs, [row.key]: e.target.checked })}
                className="h-5 w-5 accent-brand-700" aria-label={row.label}
              />
            </label>
          ))}
        </Card>
      </section>

      <Link href="/safety" className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-soft hover:shadow-card">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
          <HeartHandshake size={20} aria-hidden />
        </span>
        <span>
          <span className="block text-sm font-bold text-stone-900">{t('myWatch')}</span>
          <span className="block text-xs text-stone-500">{t('buddies')}</span>
        </span>
      </Link>

      <section className="space-y-2">
        <Button variant="secondary" className="w-full" onClick={resetDemo}>
          <RotateCcw size={16} aria-hidden />{t('resetDemo')}
        </Button>
        <Button variant="danger" className="w-full" onClick={logout}>
          <LogOut size={16} aria-hidden />{t('logout')}
        </Button>
      </section>

      <p className="text-center text-xs leading-relaxed text-stone-400">{t('privacyNote')}</p>
    </div>
  );
}
