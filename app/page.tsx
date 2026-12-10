'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound } from 'lucide-react';
import { useStore } from '@/lib/store';
import { PARA, DEMO_ACCOUNTS } from '@/lib/constants';
import { Button, Input, Label } from '@/components/ui';
import { LangSwitch } from '@/components/LangSwitch';
import { cn } from '@/lib/utils';

const NOTICES = [
  { tone: 'bg-white', tape: 'bg-red-600', rot: '-rotate-3', bn: 'ডেঙ্গু হটস্পট: ৫ নম্বর গলি', en: 'Dengue hotspot: Lane 5', subBn: '২০০ মিটারের মধ্যে সতর্ক থাকুন', subEn: 'Stay alert within 200 m' },
  { tone: 'bg-amber-100', tape: 'bg-brand-700', rot: 'rotate-2', bn: 'রাস্তার বাতি ঠিক হয়েছে ✓', en: 'Streetlight fixed ✓', subBn: '৯ দিন পর সমাধান — ৩ নম্বর গলি', subEn: 'Resolved after 9 days — Lane 3' },
  { tone: 'bg-white', tape: 'bg-amber-500', rot: '-rotate-1', bn: 'রক্ত দরকার (O+) — একজন সাড়া দিয়েছেন', en: 'Blood needed (O+) — a neighbour replied', subBn: 'পাড়ার সহায়তা বোর্ড', subEn: 'Para help board' },
] as const;

const SECTIONS = [
  { n: '01', title: 'featIssues', desc: 'featIssuesDesc' },
  { n: '02', title: 'featGreen', desc: 'featGreenDesc' },
  { n: '03', title: 'featHelp', desc: 'featHelpDesc' },
  { n: '04', title: 'featSafety', desc: 'featSafetyDesc' },
] as const;

const STEPS = [
  { title: 'landStep1Title', body: 'landStep1Body' },
  { title: 'landStep2Title', body: 'landStep2Body' },
  { title: 'landStep3Title', body: 'landStep3Body' },
  { title: 'landStep4Title', body: 'landStep4Body' },
] as const;

export default function LandingPage() {
  const { state, user, t, tx, login } = useStore();
  const router = useRouter();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(false);

  useEffect(() => {
    if (user) router.replace('/home');
  }, [user, router]);

  const joinWithCode = () => {
    if (code.trim().toUpperCase() === PARA.inviteCode) {
      login(DEMO_ACCOUNTS[0].userId);
      router.push('/home');
    } else {
      setCodeError(true);
    }
  };

  return (
    <div className="min-h-screen">
      <div className="on-dark bg-brand-800 text-white shadow-[0_4px_0_0_#F28C28]">
        <header className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-mark.png" alt="" width={40} height={40} className="h-10 w-10 rounded-lg ring-2 ring-white/25" />
          <span className="font-display text-lg font-bold">{t('appName')}</span>
          <div className="ml-auto flex items-center gap-2">
            <LangSwitch dark />
            <Link href="/login"><Button size="sm" variant="amber">{t('loginBtn')}</Button></Link>
          </div>
        </header>

        <section className="mx-auto grid max-w-5xl items-center gap-10 px-4 pb-14 pt-8 md:grid-cols-[1.15fr_1fr] md:pb-20 md:pt-12">
          <div>
            <p className="inline-block border-b-2 border-amber-500 pb-1 text-sm font-bold uppercase tracking-widest text-amber-300">
              {tx(PARA.nameBn, PARA.nameEn)} · {tx(PARA.cityBn, PARA.cityEn)}
            </p>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.15] md:text-[3.25rem]">{t('heroTitle')}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-brand-100">{t('heroSub')}</p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/login"><Button size="lg" variant="amber">{t('joinPara')}<ArrowRight size={18} aria-hidden /></Button></Link>
              <a href="#how" className="rounded-xl px-4 py-3 text-base font-bold text-white underline decoration-amber-500 decoration-2 underline-offset-4 hover:text-amber-300">{t('howItWorks')}</a>
            </div>

            <div className="mt-8 max-w-md rounded-xl border-2 border-white/20 bg-brand-900/60 p-4">
              <Label htmlFor="invite"><span className="inline-flex items-center gap-1.5 text-brand-100"><KeyRound size={15} aria-hidden />{t('inviteCodeLabel')}</span></Label>
              <div className="flex gap-2">
                <Input id="invite" value={code} onChange={(e) => { setCode(e.target.value); setCodeError(false); }} placeholder={t('enterCode')} aria-invalid={codeError} className="border-white/30 bg-white" />
                <Button onClick={joinWithCode} variant="amber">{t('joinPara')}</Button>
              </div>
              <p className="mt-2 text-xs text-brand-200">{t('inviteCodeHint')}</p>
              {codeError && <p role="alert" className="mt-2 text-sm font-bold text-amber-300">{t('invalidCode')}</p>}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm py-4" aria-hidden>
            <div className="space-y-5">
              {NOTICES.map((n, i) => (
                <div key={i} className={cn('relative rounded-md p-4 text-stone-900 shadow-stamp-orange', n.tone, n.rot, i === 1 && 'ml-6', i === 2 && 'mr-6')}>
                  <span className={cn('absolute -top-3 left-6 h-5 w-16 -rotate-3 opacity-90', n.tape)} />
                  <p className="font-display text-lg font-bold leading-snug text-brand-900">{tx(n.bn, n.en)}</p>
                  <p className="mt-1 text-sm text-stone-600">{tx(n.subBn, n.subEn)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className="mx-auto max-w-5xl px-4 py-14">
        <h2 className="title-squiggle inline-block font-display text-3xl font-bold text-brand-900">{t('featuresTitle')}</h2>
        <ol className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {SECTIONS.map((f) => (
            <li key={f.n} className="flex gap-5 border-t-2 border-brand-900 pt-4">
              <span className="font-display text-4xl font-bold leading-none text-amber-500">{f.n}</span>
              <div>
                <h3 className="font-display text-xl font-bold text-brand-900">{t(f.title)}</h3>
                <p className="mt-1.5 leading-relaxed text-stone-600">{t(f.desc)}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-10 rounded-xl border-2 border-dashed border-brand-700/40 bg-white/70 p-5 text-stone-700">
          <span className="font-display font-bold text-brand-900">{t('aiPowered')} — </span>{t('aiPoweredDesc')}
        </p>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-14">
        <h2 className="title-squiggle inline-block font-display text-3xl font-bold text-brand-900">{t('landActionTitle')}</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3" aria-hidden>
          <div className="rounded-xl border-2 border-brand-900 bg-white p-4 shadow-stamp">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-700">{t('featIssues')}</p>
            <p className="mt-2 font-display text-lg font-bold text-brand-900">{tx('মূল সড়কে বড় গর্ত', 'Large pothole on the main road')}</p>
            <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-bold">
              <span className="rounded-md bg-red-100 px-2 py-0.5 text-red-800">{tx('বেশি গুরুত্ব', 'High priority')}</span>
              <span className="rounded-md bg-brand-100 px-2 py-0.5 text-brand-900">{tx('কাজ চলছে', 'In progress')}</span>
            </div>
            <p className="mt-3 text-sm text-stone-600">{tx('১২ জন “আমিও” বলেছেন · ডিএনসিসি-র জন্য অভিযোগপত্র প্রস্তুত', '12 neighbours said “Me too” · complaint letter ready for DNCC')}</p>
          </div>
          <div className="rounded-xl border-2 border-red-700 border-l-[10px] bg-white p-4 shadow-stamp">
            <p className="text-xs font-bold uppercase tracking-wider text-red-700">{t('featSafety')}</p>
            <p className="mt-2 font-display text-lg font-bold text-stone-900">{tx('মূল সড়কে জলাবদ্ধতা', 'Waterlogging on the main road')}</p>
            <p className="mt-3 text-sm text-stone-600">{tx('অ্যালার্টের এলাকায় থাকা প্রতিবেশীদের খোঁজ নিতে বন্ধুরা চেকলিস্ট পান।', 'Check-in buddies get a checklist to look in on neighbours inside the alert area.')}</p>
            <div className="mt-3 flex gap-1.5 text-xs font-bold">
              <span className="rounded-md bg-brand-700 px-2 py-0.5 text-white">{tx('ভালো আছেন ✓', 'Safe ✓')}</span>
              <span className="rounded-md bg-amber-500 px-2 py-0.5 text-brand-950">{tx('ফোনে পাওয়া যায়নি', 'Not reachable')}</span>
            </div>
          </div>
          <div className="rounded-xl border-2 border-brand-900 bg-white p-4 shadow-stamp">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-700">{t('featHelp')}</p>
            <p className="mt-2 font-display text-lg font-bold text-brand-900">{tx('রক্ত দরকার (O+)', 'Blood needed (O+)')}</p>
            <p className="mt-3 text-sm text-stone-600">{tx('প্রতিবেশীরা সাড়া দেন, অনুরোধকারী “পূরণ হয়েছে” চিহ্নিত করেন, সহায়কের পয়েন্ট বাড়ে।', 'Neighbours respond, the requester marks it fulfilled, and the helper earns points.')}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-stone-500">{t('landActionNote')}</p>
      </section>

      <section id="how" className="border-y-2 border-brand-900/15 bg-white/70">
        <div className="mx-auto max-w-5xl px-4 py-14">
          <h2 className="title-squiggle inline-block font-display text-3xl font-bold text-brand-900">{t('howItWorks')}</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-xl border-2 border-brand-900 bg-white p-5 shadow-stamp">
                <span className="absolute -top-4 left-4 flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 font-display text-base font-bold text-brand-950">{i + 1}</span>
                <h3 className="mt-2 font-display text-lg font-bold text-brand-900">{t(s.title)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">{t(s.body)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="on-dark bg-brand-900 py-6 text-center text-xs text-brand-200">
        {t('landingFooter')} · {state.lang === 'bn' ? 'পাড়াকানেক্ট' : 'ParaConnect'}
      </footer>
    </div>
  );
}
