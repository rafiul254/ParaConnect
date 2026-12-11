'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  MapPin, Users, Siren, HeartHandshake, Trash2, CalendarDays,
  Sparkles, RefreshCw, ArrowRight, Pin, Check, X,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { PARA, WEEKDAYS_BN, WEEKDAYS_EN } from '@/lib/constants';
import { SectionTitle, Button, EmptyState } from '@/components/ui';
import { IssueCard } from '@/features/IssueCard';
import { aiDigest } from '@/lib/ai';
import { formatDateTime, formatDistance, timeAgo } from '@/lib/utils';

export default function HomePage() {
  const { state, user, activeAlerts, hiddenAlertCount, t, tx, num, toggleAlertSafe, dismissAlert, restoreAlerts, markOk } = useStore();
  const lang = state.lang;
  const [digest, setDigest] = useState('');
  const [digestLoading, setDigestLoading] = useState(true);

  const openIssues = useMemo(
      () => state.issues.filter((i) => i.status !== 'resolved').slice(0, 3),
      [state.issues],
  );
  const nextPickup = useMemo(() => {
    const today = new Date().getDay();
    return [...state.schedules].sort(
        (a, b) => ((a.weekday - today + 7) % 7) - ((b.weekday - today + 7) % 7),
    )[0];
  }, [state.schedules]);
  const nextEvent = useMemo(
      () => state.events.filter((e) => new Date(e.startsAt) > new Date()).sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))[0],
      [state.events],
  );
  const totals = useMemo(() => {
    const sum = (type: string) => state.impactLogs.filter((l) => l.type === type).reduce((a, l) => a + l.value, 0);
    return { wasteKg: sum('waste_kg'), trees: sum('trees'), cleanups: sum('cleanup'), items: sum('items_shared') };
  }, [state.impactLogs]);
  const myWatch = user ? state.watch.find((w) => w.userId === user.id) : undefined;
  const pinnedNotice = state.notices.find((n) => n.pinned);

  const loadDigest = async () => {
    setDigestLoading(true);
    const resolved = state.issues.filter((i) => i.status === 'resolved').length;
    const critical = state.issues.filter((i) => i.status !== 'resolved' && i.severity === 'high');
    const upcoming = state.events.filter((e) => new Date(e.startsAt) > new Date());
    const topHelpers = [...state.users].sort((a, b) => b.helperPoints - a.helperPoints).slice(0, 3);
    const { text } = await aiDigest({
      resolvedCount: resolved,
      openCritical: critical.map((i) => ({ title: i.title, titleEn: i.titleEn })),
      upcomingDrives: upcoming.map((e) => ({ title: e.title, titleEn: e.titleEn, startsAt: e.startsAt })),
      topHelpers: topHelpers.map((u) => ({ name: u.name, nameEn: u.nameEn, points: u.helperPoints })),
      wasteKg: totals.wasteKg, trees: totals.trees,
    }, lang);
    setDigest(text);
    setDigestLoading(false);
  };

  // Re-generate the digest whenever the language changes so it never stays in the old language
  useEffect(() => { loadDigest(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const displayName = user ? tx(user.name, user.nameEn) : '';
  const quick = [
    { href: '/report', icon: MapPin, label: 'reportIssue', cls: 'bg-brand-700 text-white', shadow: 'shadow-stamp-orange' },
    { href: '/help', icon: Users, label: 'askHelp', cls: 'bg-amber-500 text-brand-950', shadow: 'shadow-stamp' },
    { href: '/safety', icon: Siren, label: 'postAlert', cls: 'bg-red-700 text-white', shadow: 'shadow-stamp' },
  ] as const;

  const impact = [
    { value: totals.wasteKg, label: 'wasteKg' },
    { value: totals.trees, label: 'treesPlanted' },
    { value: totals.cleanups, label: 'cleanupsHeld' },
    { value: totals.items, label: 'itemsShared' },
  ] as const;

  return (
      <div className="space-y-9">
        <section className="on-dark overflow-hidden rounded-2xl border-2 border-brand-950 bg-brand-800 p-6 text-white shadow-stamp-orange md:p-8">
          <p className="text-sm font-bold uppercase tracking-widest text-amber-300">
            {tx(PARA.nameBn, PARA.nameEn)} · {tx(PARA.cityBn, PARA.cityEn)}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold md:text-4xl">{`${t('greeting')}, ${displayName}`}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-brand-100">
            <span><b className="font-display text-2xl text-white">{num(state.issues.filter((i) => i.status !== 'resolved').length)}</b> {t('openIssues')}</span>
            <span><b className="font-display text-2xl text-white">{num(activeAlerts.length)}</b> {t('activeAlerts')}</span>
          </div>
          <Link href="/report" className="mt-6 inline-block">
            <Button variant="amber" size="lg"><MapPin size={18} aria-hidden />{t('reportIssue')}<ArrowRight size={18} aria-hidden /></Button>
          </Link>
        </section>

        {pinnedNotice && (
            <Link href="/help" className="relative block -rotate-[0.6deg] rounded-md border border-amber-300 bg-amber-100 p-4 pl-5 shadow-soft hover:rotate-0">
              <Pin size={18} className="absolute -top-2 left-4 rotate-12 text-red-700" aria-hidden />
              <p className="font-display text-lg font-bold text-amber-900">{tx(pinnedNotice.title, pinnedNotice.titleEn)}</p>
              <p className="mt-0.5 text-sm text-amber-900/80">{tx(pinnedNotice.body, pinnedNotice.bodyEn)}</p>
            </Link>
        )}

        {activeAlerts.length > 0 && (
            <section aria-label={t('activeAlerts')}>
              <SectionTitle>{t('activeAlerts')}</SectionTitle>
              <div className="space-y-3">
                {activeAlerts.map((a) => (
                    <article key={a.id} className="rounded-xl border-2 border-red-700 border-l-[10px] bg-white p-4">
                      <div className="flex items-start gap-3">
                        <Siren size={22} className="mt-1 shrink-0 text-red-700" aria-hidden />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display text-lg font-bold text-stone-900">{tx(a.title, a.titleEn)}</h3>
                          <p className="mt-0.5 text-sm text-stone-700">{tx(a.description, a.descriptionEn)}</p>
                          <p className="mt-1 text-xs text-stone-500">{timeAgo(a.createdAt, lang)} · {t('radiusShort')} {formatDistance(a.radiusM, lang)}</p>
                        </div>
                      </div>
                      {(() => {
                        const safeList = state.alertConfirmations[a.id] ?? [];
                        const iAmSafe = Boolean(user && safeList.includes(user.id));
                        return (
                            <>
                              <p className="mt-2 text-xs font-bold text-brand-800">{num(safeList.length)} {t('confirmed')}</p>
                              <div className="mt-3 flex gap-2">
                                <Link href={`/safety?alert=${a.id}#alert-map`} className="flex-1"><Button variant="danger" className="w-full"><MapPin size={16} aria-hidden />{t('viewOnMap')}</Button></Link>
                                <Button variant={iAmSafe ? 'ghost' : 'secondary'} onClick={() => toggleAlertSafe(a.id)} aria-pressed={iAmSafe}>
                                  {iAmSafe ? <><Check size={16} aria-hidden />{t('youAreSafe')} · {t('undoSafe')}</> : t('confirmSafe')}
                                </Button>
                                <Button variant="ghost" onClick={() => dismissAlert(a.id)} aria-label={t('removeFromMap')} title={t('removeFromMap')}>
                                  <X size={18} aria-hidden />
                                </Button>
                              </div>
                            </>
                        );
                      })()}
                    </article>
                ))}
              </div>
            </section>
        )}

        {hiddenAlertCount > 0 && (
            <p className="text-sm text-stone-600">
              {num(hiddenAlertCount)} {t('hiddenAlerts')} ·{' '}
              <button onClick={restoreAlerts} className="font-bold text-brand-700 underline decoration-amber-500 decoration-2 underline-offset-4">{t('showHiddenAlerts')}</button>
            </p>
        )}

        <section>
          <SectionTitle>{t('quickActions')}</SectionTitle>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {quick.map((q) => (
                <Link key={q.href} href={q.href} className={`group flex min-h-[88px] flex-col justify-between rounded-xl border-2 border-brand-950 p-3.5 transition-transform hover:-translate-y-0.5 ${q.cls} ${q.shadow}`}>
                  <q.icon size={22} aria-hidden />
                  <span className="mt-3 flex items-center justify-between gap-1 font-display text-base font-bold leading-tight">
                {t(q.label)}<ArrowRight size={16} className="shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
                </Link>
            ))}
            <button
                onClick={markOk}
                disabled={!myWatch?.okCheckinEnabled}
                className="group flex min-h-[88px] flex-col justify-between rounded-xl border-2 border-brand-950 bg-white p-3.5 text-left text-brand-900 shadow-stamp transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
            >
              <HeartHandshake size={22} aria-hidden />
              <span className="mt-3 font-display text-base font-bold leading-tight">{t('imOk')}</span>
            </button>
          </div>
          {myWatch?.okCheckinEnabled && (
              <p className="mt-2 text-xs text-stone-600">{t('lastOk')}: {myWatch.lastOkAt ? timeAgo(myWatch.lastOkAt, lang) : '—'}</p>
          )}
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          {nextPickup && (
              <div className="rounded-xl border-2 border-brand-900/25 bg-white p-4">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-700"><Trash2 size={14} aria-hidden />{t('upcomingPickup')}</p>
                <p className="mt-2 font-display text-2xl font-bold text-brand-900">{(lang === 'bn' ? WEEKDAYS_BN : WEEKDAYS_EN)[nextPickup.weekday]}</p>
                <p className="text-sm font-bold text-stone-700">{tx(nextPickup.timeWindow, nextPickup.timeWindowEn)}</p>
                <p className="mt-1 text-sm text-stone-600">{tx(nextPickup.notes, nextPickup.notesEn)}</p>
              </div>
          )}
          {nextEvent && (
              <Link href="/green" className="block rounded-xl border-2 border-brand-900/25 bg-white p-4 hover:border-brand-700">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-700"><CalendarDays size={14} aria-hidden />{t('nextCleanup')}</p>
                <p className="mt-2 font-display text-2xl font-bold leading-tight text-brand-900">{tx(nextEvent.title, nextEvent.titleEn)}</p>
                <p className="mt-1 text-sm text-stone-600">{formatDateTime(nextEvent.startsAt, lang)}</p>
              </Link>
          )}
        </section>

        <section>
          <SectionTitle action={<Link href="/issues" className="text-sm font-bold text-brand-700 underline decoration-amber-500 decoration-2 underline-offset-4">{t('viewAll')}</Link>}>
            {t('nearbyIssues')}
          </SectionTitle>
          {openIssues.length === 0 ? (
              <EmptyState message={t('noIssues')} />
          ) : (
              <div className="space-y-3">{openIssues.map((i) => <IssueCard key={i.id} issue={i} />)}</div>
          )}
        </section>

        <section>
          <SectionTitle>{t('impactTitle')}</SectionTitle>
          <dl className="grid grid-cols-2 overflow-hidden rounded-xl border-2 border-brand-900 bg-white sm:grid-cols-4">
            {impact.map((s, i) => (
                <div key={s.label} className={`p-4 text-center ${i > 0 ? 'sm:border-l-2' : ''} ${i % 2 === 1 ? 'border-l-2' : ''} ${i >= 2 ? 'border-t-2 sm:border-t-0' : ''} border-brand-900/20`}>
                  <dd className="font-display text-4xl font-bold text-brand-800">{num(s.value)}</dd>
                  <dt className="mt-1 text-xs font-bold text-stone-600">{t(s.label)}</dt>
                </div>
            ))}
          </dl>
        </section>

        <section>
          <SectionTitle action={
                           <button onClick={loadDigest} aria-label={t('viewDigest')} className="flex items-center gap-1 text-sm font-bold text-brand-700 hover:underline">
                            <RefreshCw size={14} aria-hidden />{t('viewDigest')}
                          </button>
                        }>
            <span className="inline-flex items-center gap-1.5">{t('digestTitle')}<Sparkles size={16} className="text-amber-600" aria-hidden /></span>
          </SectionTitle>
          <div className="whitespace-pre-line rounded-xl border-2 border-brand-900/20 border-l-[10px] border-l-amber-500 bg-white p-4 text-sm leading-relaxed text-stone-700">
            {digestLoading ? t('loading') : digest}
          </div>
        </section>

        <p className="text-center text-xs leading-relaxed text-stone-500">{t('privacyNote')}</p>
      </div>
  );
}
