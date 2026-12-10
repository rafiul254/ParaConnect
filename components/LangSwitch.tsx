'use client';

import { useStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export function LangSwitch({ dark = false }: { dark?: boolean }) {
  const { state, setLang, t } = useStore();
  return (
    <div
      role="group"
      aria-label={t('language')}
      className={cn('flex overflow-hidden rounded-lg border-2 text-xs font-bold', dark ? 'border-white/30' : 'border-brand-900/30')}
    >
      {(['bn', 'en'] as const).map((l) => {
        const on = state.lang === l;
        return (
          <button
            key={l}
            onClick={() => setLang(l)}
            aria-pressed={on}
            lang={l}
            className={cn(
              'min-h-[36px] px-2.5',
              on ? 'bg-amber-500 text-brand-950' : dark ? 'text-white hover:bg-white/10' : 'text-brand-900 hover:bg-brand-50',
            )}
          >
            {l === 'bn' ? 'বাং' : 'EN'}
          </button>
        );
      })}
    </div>
  );
}
