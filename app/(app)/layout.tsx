'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home, MapPin, Plus, Leaf, ShieldAlert, Bell, Siren, WifiOff,
  Info, Accessibility, Check, Users, type LucideIcon,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import type { TKey } from '@/lib/i18n';
import { PARA } from '@/lib/constants';
import { Avatar, Button, Skeleton } from '@/components/ui';
import { AssistantChat } from '@/features/AssistantChat';
import { cn, timeAgo } from '@/lib/utils';

const DESKTOP_NAV = [
  { href: '/home', key: 'navHome', icon: Home },
  { href: '/issues', key: 'navIssues', icon: MapPin },
  { href: '/green', key: 'navGreen', icon: Leaf },
  { href: '/help', key: 'navHelp', icon: Users },
  { href: '/safety', key: 'navSafety', icon: ShieldAlert },
  { href: '/about', key: 'navAbout', icon: Info },
] as const;

const MOBILE_NAV: { href: string; key: TKey; icon: LucideIcon; fab?: boolean }[] = [
  { href: '/home', key: 'navHome', icon: Home },
  { href: '/issues', key: 'navIssues', icon: MapPin },
  { href: '/report', key: 'navReport', icon: Plus, fab: true },
  { href: '/green', key: 'navGreen', icon: Leaf },
  { href: '/safety', key: 'navSafety', icon: ShieldAlert },
];

const TOUR_STEPS = [
  { title: 'tour1Title', body: 'tour1Body' },
  { title: 'tour2Title', body: 'tour2Body' },
  { title: 'tour3Title', body: 'tour3Body' },
] as const;

export default function AppLayout({ children }: { children: ReactNode }) {
  const { state, user, ready, activeAlerts, t, tx, num, setLang, setElderly, setTourDone, markNotificationsRead, toasts } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [online, setOnline] = useState(true);

  // Wait for the saved login to load before deciding to redirect (refresh / deep links keep their page)
  useEffect(() => {
    if (ready && !user) router.replace('/login');
  }, [ready, user, router]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  if (!user) {
    return (
        <div className="mx-auto max-w-3xl space-y-4 p-6" aria-busy="true">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
    );
  }

  const myNotifs = state.notifications.filter((n) => n.userId === user.id).slice().reverse();
  const unread = myNotifs.filter((n) => !n.read).length;
  const showTour = user && !state.tourDone;

  const isActive = (href: string) => pathname === href || (href !== '/home' && pathname.startsWith(href));

  const lang = state.lang;
  const alertLink = activeAlerts[0] ? `/safety?alert=${activeAlerts[0].id}#alert-map` : '/safety';

  return (
      <div className={cn(state.elderly && 'elderly-root')}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-lg focus:bg-amber-500 focus:px-4 focus:py-2 focus:font-bold focus:text-brand-950">
          {t('skipToContent')}
        </a>

        <header className="on-dark sticky top-0 z-40 bg-brand-800 text-white shadow-[0_3px_0_0_#F28C28]">
          <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
            <Link href="/home" className="flex items-center gap-2.5 rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-mark.png" alt="" width={40} height={40} className="h-10 w-10 rounded-lg ring-2 ring-white/25" />
              <span className="leading-tight">
              <span className="block font-display text-[17px] font-bold">{t('appName')}</span>
              <span className="hidden text-[11px] text-brand-200 sm:block">{lang === 'bn' ? PARA.nameBn : PARA.nameEn} · {lang === 'bn' ? PARA.cityBn : PARA.cityEn}</span>
            </span>
            </Link>

            <nav className="ml-4 hidden items-stretch md:flex" aria-label="Main">
              {[...DESKTOP_NAV, ...(user.role === 'moderator' ? [{ href: '/moderator', key: 'navModerator' as const, icon: Users }] : [])].map((n) => (
                  <Link
                      key={n.href}
                      href={n.href}
                      aria-current={isActive(n.href) ? 'page' : undefined}
                      className={cn('flex h-16 items-center border-b-4 px-3 text-sm font-bold transition-colors', isActive(n.href) ? 'border-amber-500 text-white' : 'border-transparent text-brand-100 hover:text-white')}
                  >
                    {t(n.key)}
                  </Link>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-1.5">
              <div role="group" aria-label={t('language')} className="flex overflow-hidden rounded-lg border-2 border-white/30 text-xs font-bold">
                {(['bn', 'en'] as const).map((l) => (
                    <button
                        key={l}
                        onClick={() => setLang(l)}
                        aria-pressed={lang === l}
                        lang={l}
                        className={cn('min-h-[36px] px-2.5', lang === l ? 'bg-amber-500 text-brand-950' : 'text-white hover:bg-white/10')}
                    >
                      {l === 'bn' ? 'বাং' : 'EN'}
                    </button>
                ))}
              </div>

              <button
                  onClick={() => setElderly(!state.elderly)}
                  aria-pressed={state.elderly}
                  aria-label={t('elderlyMode')}
                  title={t('elderlyMode')}
                  className={cn('flex h-10 w-10 items-center justify-center rounded-lg', state.elderly ? 'bg-amber-500 text-brand-950' : 'text-white hover:bg-white/10')}
              >
                <Accessibility size={20} aria-hidden />
              </button>

              <div className="relative">
                <button
                    onClick={() => setNotifOpen((o) => !o)}
                    aria-label={t('notifications')}
                    aria-expanded={notifOpen}
                    className="relative flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10"
                >
                  <Bell size={20} aria-hidden />
                  {unread > 0 && (
                      <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-brand-950">
                    {num(unread)}
                  </span>
                  )}
                </button>
                {notifOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} aria-hidden />
                      <div className="absolute right-0 z-50 mt-2 w-80 max-w-[85vw] overflow-hidden rounded-2xl border-2 border-brand-900 bg-white text-stone-900 shadow-stamp">
                        <div className="flex items-center justify-between border-b-2 border-brand-900/10 bg-brand-50 px-4 py-2.5">
                          <span className="font-display text-sm font-bold text-brand-900">{t('notifications')}</span>
                          <button onClick={() => { markNotificationsRead(); }} className="text-xs font-bold text-brand-700 hover:underline">{t('markRead')}</button>
                        </div>
                        <div className="max-h-80 overflow-y-auto">
                          {myNotifs.length === 0 && <p className="px-4 py-6 text-center text-sm text-stone-500">{t('noNotifications')}</p>}
                          {myNotifs.map((n) => (
                              <Link key={n.id} href={n.link} onClick={() => setNotifOpen(false)} className={cn('block border-b border-stone-100 px-4 py-3 hover:bg-amber-50', !n.read && 'bg-amber-50/70')}>
                                <p className="text-sm font-bold text-stone-900">{tx(n.title, n.titleEn)}</p>
                                <p className="text-xs text-stone-600">{tx(n.body, n.bodyEn)}</p>
                                <p className="mt-0.5 text-[11px] text-stone-500">{timeAgo(n.createdAt, lang)}</p>
                              </Link>
                          ))}
                        </div>
                      </div>
                    </>
                )}
              </div>

              <Link href="/profile" aria-label={t('navProfile')} className="rounded-full ring-2 ring-white/30 hover:ring-amber-500">
                <Avatar name={lang === 'bn' ? user.name : user.nameEn} color={user.avatarColor} />
              </Link>
            </div>
          </div>

          {activeAlerts.length > 0 && (
              <Link href={alertLink} className="flex items-center gap-2.5 bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-600">
            <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
            </span>
                <Siren size={16} aria-hidden className="shrink-0" />
                <span className="truncate">{tx(activeAlerts[0].title, activeAlerts[0].titleEn)}</span>
                <span className="ml-auto flex shrink-0 items-center gap-2 text-xs">
              {activeAlerts.length > 1 && <span className="rounded bg-white/25 px-1.5 py-0.5">+{num(activeAlerts.length - 1)}</span>}
                  <span className="underline">{t('viewOnMap')}</span>
            </span>
              </Link>
          )}
          {!online && (
              <div className="flex items-center gap-2 bg-amber-100 px-4 py-1.5 text-xs font-bold text-amber-900">
                <WifiOff size={14} aria-hidden />{t('offline')}
              </div>
          )}
        </header>

        <main id="main" className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:pb-12">{children}</main>

        <nav className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-brand-900/15 bg-white md:hidden" aria-label="Main">
          <div className="mx-auto grid max-w-md grid-cols-5">
            {MOBILE_NAV.map((n) => {
              const Icon = n.icon;
              const active = isActive(n.href);
              if (n.fab) {
                return (
                    <Link key={n.href} href={n.href} aria-label={t(n.key)} className="flex flex-col items-center justify-center py-1.5">
                  <span className="flex h-12 w-12 -translate-y-3 items-center justify-center rounded-xl border-b-4 border-amber-800 bg-amber-500 text-brand-950 ring-4 ring-white">
                    <Icon size={24} aria-hidden />
                  </span>
                      <span className="-mt-2 text-[11px] font-bold text-brand-900">{t(n.key)}</span>
                    </Link>
                );
              }
              return (
                  <Link key={n.href} href={n.href} aria-current={active ? 'page' : undefined} className={cn('relative flex flex-col items-center gap-0.5 py-2', active ? 'text-brand-800' : 'text-stone-500')}>
                    {active && <span className="absolute inset-x-4 top-0 h-1 rounded-b bg-amber-500" aria-hidden />}
                    <Icon size={22} aria-hidden />
                    <span className="text-[11px] font-bold">{t(n.key)}</span>
                  </Link>
              );
            })}
          </div>
        </nav>

        <AssistantChat />

        <div className="pointer-events-none fixed left-1/2 top-20 z-[70] flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4" aria-live="polite">
          {toasts.map((toast) => (
              <div key={toast.id} className="pointer-events-auto flex items-center gap-2 rounded-xl border-2 border-brand-950 bg-brand-900 px-4 py-2.5 text-sm font-bold text-white shadow-stamp-orange">
                <Check size={16} className="text-amber-400" aria-hidden />{t(toast.key)}
              </div>
          ))}
        </div>

        {showTour && (
            <div className="fixed inset-0 z-[60] flex items-end justify-center bg-brand-950/60 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="tour-title">
              <div className="w-full max-w-sm rounded-2xl border-2 border-brand-900 bg-white p-6 shadow-stamp">
                <div className="mb-4 flex gap-1.5" aria-hidden>
                  {TOUR_STEPS.map((_, i) => (
                      <span key={i} className={cn('h-1.5 flex-1 rounded-full', i <= tourStep ? 'bg-amber-500' : 'bg-stone-200')} />
                  ))}
                </div>
                <h2 id="tour-title" className="font-display text-xl font-bold text-brand-900">{t(TOUR_STEPS[tourStep].title)}</h2>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{t(TOUR_STEPS[tourStep].body)}</p>
                <div className="mt-6 flex items-center justify-between">
                  <button onClick={() => setTourDone()} className="text-sm font-bold text-stone-500 hover:text-stone-800">{t('skip')}</button>
                  {tourStep < TOUR_STEPS.length - 1 ? (
                      <Button onClick={() => setTourStep((s) => s + 1)}>{t('next')}</Button>
                  ) : (
                      <Button onClick={() => setTourDone()}>{t('finish')}</Button>
                  )}
                </div>
              </div>
            </div>
        )}
      </div>
  );
}
