'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, X, Loader2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { aiAssistant } from '@/lib/ai';
import { WEEKDAYS_BN, WEEKDAYS_EN } from '@/lib/constants';
import { Button, Input } from '@/components/ui';
import { cn } from '@/lib/utils';

interface Msg { role: 'user' | 'bot'; text: string }

export function AssistantChat() {
  const { state, t } = useStore();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, busy]);

  const buildContext = () => {
    const openIssues = state.issues.filter((i) => i.status !== 'resolved');
    const today = new Date().getDay();
    const sorted = [...state.schedules].sort(
      (a, b) => ((a.weekday - today + 7) % 7) - ((b.weekday - today + 7) % 7),
    );
    const next = sorted[0];
    const wasteBn = { organic: 'জৈব', plastic: 'প্লাস্টিক', paper: 'কাগজ', glass: 'কাচ', ewaste: 'ই-বর্জ্য', hazardous: 'বিপজ্জনক' }[next?.wasteType ?? 'organic'];
    const wasteEn = { organic: 'Organic', plastic: 'Plastic', paper: 'Paper', glass: 'Glass', ewaste: 'E-waste', hazardous: 'Hazardous' }[next?.wasteType ?? 'organic'];
    return {
      openCount: openIssues.length,
      criticalCount: openIssues.filter((i) => i.severity === 'high').length,
      topIssues: openIssues.slice(0, 3).map((i) => ({ title: i.title, titleEn: i.titleEn })),
      nextPickup: next ? `${WEEKDAYS_BN[next.weekday]} ${next.timeWindow} (${wasteBn})` : '—',
      nextPickupEn: next ? `${WEEKDAYS_EN[next.weekday]} ${next.timeWindowEn ?? next.timeWindow} (${wasteEn})` : '—',
      activeAlerts: state.alerts.filter((a) => a.isActive).map((a) => ({ title: a.title, titleEn: a.titleEn })),
    };
  };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setMsgs((m) => [...m, { role: 'user', text: q }]);
    setInput('');
    setBusy(true);
    const { reply } = await aiAssistant(q, state.lang, buildContext());
    setMsgs((m) => [...m, { role: 'bot', text: reply }]);
    setBusy(false);
  };

  const chips = ['askOffice', 'askPickup', 'askOpenIssues', 'askReport'] as const;

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={t('assistantTitle')}
        aria-expanded={open}
        className="fixed bottom-24 right-4 z-50 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-2 border-brand-950 bg-brand-700 shadow-stamp-orange transition-transform hover:-translate-y-0.5 md:bottom-6 md:right-6"
      >
        {open
          ? <X size={24} className="text-white" aria-hidden />
          // eslint-disable-next-line @next/next/no-img-element
          : <img src="/brand/parabondhu.png" alt="" width={56} height={56} className="h-full w-full object-cover" />}
      </button>

      {open && (
        <div className="fixed bottom-40 right-4 z-50 flex h-[62vh] max-h-[540px] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card md:bottom-24" role="dialog" aria-label={t('assistantTitle')}>
          <div className="on-dark flex items-center gap-3 bg-brand-800 px-4 py-3 text-white shadow-[0_3px_0_0_#F28C28]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/parabondhu.gif" alt="" width={40} height={40} className="h-10 w-10 rounded-full bg-brand-950 ring-2 ring-white/30" />
            <div className="leading-tight">
              <h2 className="font-display text-lg font-bold">{t('assistantTitle')}</h2>
              <p className="text-xs text-brand-200">{t('assistantTagline')}</p>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-cream px-3 py-3">
            <div className="max-w-[85%] whitespace-pre-line rounded-2xl bg-white px-3.5 py-2.5 text-sm leading-relaxed text-stone-800 shadow-soft">
              {t('assistantGreeting')}
            </div>
            {msgs.map((m, i) => (
              <div key={i} className={cn('max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed', m.role === 'user' ? 'ml-auto bg-brand-700 text-white' : 'bg-white text-stone-800 shadow-soft')}>
                {m.text}
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-sm text-stone-500">
                <Loader2 size={14} className="animate-spin" aria-hidden />{t('typing')}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-stone-200 px-3 py-2">
            {chips.map((c) => (
              <button key={c} onClick={() => send(t(c))} className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800 hover:bg-brand-100">
                {t(c)}
              </button>
            ))}
          </div>

          <form
            className="flex gap-2 border-t border-stone-200 p-2"
            onSubmit={(e) => { e.preventDefault(); send(input); }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('assistantPlaceholder')}
              aria-label={t('assistantPlaceholder')}
              className="min-h-[40px]"
            />
            <Button type="submit" size="sm" aria-label={t('sendResponse')} disabled={busy || !input.trim()}>
              <Send size={16} aria-hidden />
            </Button>
          </form>
        </div>
      )}
    </>
  );
}
