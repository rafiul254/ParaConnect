'use client';

import { useStore } from '@/lib/store';
import { Card, SectionTitle } from '@/components/ui';

export default function AboutPage() {
  const { t } = useStore();

  const sections = [
    { title: 'problemTitle', body: 'problemBody' },
    { title: 'solutionTitle', body: 'solutionBody' },
    { title: 'howTitle', body: 'howBody' },
    { title: 'themeTitle', body: 'themeBody' },
    { title: 'techTitle', body: 'techBody' },
    { title: 'creditsTitle', body: 'creditsBody' },
  ] as const;

  return (
    <div className="space-y-5">
      <h1 className="title-squiggle inline-block text-3xl font-bold text-brand-900">{t('aboutTitle')}</h1>
      {sections.map((s) => (
        <Card key={s.title} className="p-5">
          <SectionTitle>{t(s.title)}</SectionTitle>
          <p className="text-[15px] leading-relaxed text-stone-700">{t(s.body)}</p>
        </Card>
      ))}
      <Card className="border-amber-300 bg-amber-50 p-5">
        <SectionTitle>{t('privacyTitle')}</SectionTitle>
        <p className="text-sm leading-relaxed text-stone-700">
          {t('privacyNote')}
        </p>
      </Card>
    </div>
  );
}
