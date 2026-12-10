'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { List, Map as MapIcon, SearchX } from 'lucide-react';
import { useStore } from '@/lib/store';
import { CATEGORIES, PARA } from '@/lib/constants';
import type { IssueCategory, IssueStatus } from '@/lib/types';
import { Card, Select, EmptyState } from '@/components/ui';
import { IssueCard } from '@/features/IssueCard';
import { cn } from '@/lib/utils';

const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });

const STATUS_COLOR: Record<IssueStatus, string> = {
  reported: '#f59e0b', acknowledged: '#0284c7', in_progress: '#0f766e', resolved: '#059669',
};

type SortKey = 'newest' | 'upvoted';

export default function IssuesPage() {
  const { state, t } = useStore();
  const lang = state.lang;
  const [category, setCategory] = useState<'all' | IssueCategory>('all');
  const [status, setStatus] = useState<'all' | IssueStatus>('all');
  const [sort, setSort] = useState<SortKey>('newest');
  const [view, setView] = useState<'list' | 'map'>('list');

  const filtered = useMemo(() => {
    let list = state.issues.filter(
      (i) => (category === 'all' || i.category === category) && (status === 'all' || i.status === status),
    );
    list = [...list].sort((a, b) =>
      sort === 'newest'
        ? +new Date(b.createdAt) - +new Date(a.createdAt)
        : (state.upvotes[b.id]?.length ?? 0) - (state.upvotes[a.id]?.length ?? 0),
    );
    return list;
  }, [state.issues, state.upvotes, category, status, sort]);

  const markers = useMemo(
    () => filtered.map((i) => ({
      lat: i.lat, lng: i.lng,
      title: lang === 'bn' ? i.title : i.titleEn,
      color: STATUS_COLOR[i.status],
      pulse: i.severity === 'high' && i.status !== 'resolved',
    })),
    [filtered, lang],
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-stone-900">{t('issuesTitle')}</h1>

      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('filterCategory')}>
          <button
            onClick={() => setCategory('all')}
            className={cn('rounded-full px-3 py-1.5 text-xs font-bold', category === 'all' ? 'bg-brand-700 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200')}
          >
            {t('all')}
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={cn('rounded-full px-3 py-1.5 text-xs font-bold', category === c.id ? 'bg-brand-700 text-white' : 'bg-stone-100 text-stone-700 hover:bg-stone-200')}
            >
              {lang === 'bn' ? c.bn : c.en}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={status} onChange={(e) => setStatus(e.target.value as never)} aria-label={t('filterStatus')} className="w-auto">
            <option value="all">{t('filterStatus')}: {t('all')}</option>
            <option value="reported">{t('stReported')}</option>
            <option value="acknowledged">{t('stAcknowledged')}</option>
            <option value="in_progress">{t('stInProgress')}</option>
            <option value="resolved">{t('stResolved')}</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label={t('sortBy')} className="w-auto">
            <option value="newest">{t('newest')}</option>
            <option value="upvoted">{t('mostUpvoted')}</option>
          </Select>
          <div className="ml-auto flex rounded-xl border border-stone-200 p-1" role="group" aria-label={t('mapView')}>
            <button onClick={() => setView('list')} aria-pressed={view === 'list'} className={cn('flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold', view === 'list' ? 'bg-brand-700 text-white' : 'text-stone-600')}>
              <List size={14} aria-hidden />{t('listView')}
            </button>
            <button onClick={() => setView('map')} aria-pressed={view === 'map'} className={cn('flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold', view === 'map' ? 'bg-brand-700 text-white' : 'text-stone-600')}>
              <MapIcon size={14} aria-hidden />{t('mapView')}
            </button>
          </div>
        </div>
      </Card>

      {view === 'map' ? (
        <MapView markers={markers} center={[PARA.centerLat, PARA.centerLng]} height={420} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={SearchX} message={t('noIssues')} />
      ) : (
        <div className="space-y-3">
          {filtered.map((i) => <IssueCard key={i.id} issue={i} />)}
        </div>
      )}
    </div>
  );
}
