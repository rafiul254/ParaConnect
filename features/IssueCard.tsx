'use client';

import Link from 'next/link';
import { ThumbsUp, MapPin, MessageCircle } from 'lucide-react';
import type { Issue } from '@/lib/types';
import { useStore } from '@/lib/store';
import { timeAgo, distanceM, formatDistance } from '@/lib/utils';
import { PARA, categoryById } from '@/lib/constants';
import { StatusBadge, SeverityBadge, CategoryBadge } from '@/components/ui';

export function IssueCard({ issue }: { issue: Issue }) {
  const { state, t, tx, num } = useStore();
  const lang = state.lang;
  const upvotes = state.upvotes[issue.id]?.length ?? 0;
  const commentCount = state.comments.filter((c) => c.issueId === issue.id).length;
  const dist = distanceM(PARA.centerLat, PARA.centerLng, issue.lat, issue.lng);
  const statusKey = { reported: 'stReported', acknowledged: 'stAcknowledged', in_progress: 'stInProgress', resolved: 'stResolved' }[issue.status] as Parameters<typeof t>[0];
  const sevKey = { low: 'sevLow', medium: 'sevMedium', high: 'sevHigh' }[issue.severity] as Parameters<typeof t>[0];

  const CategoryIcon = categoryById(issue.category).icon;

  return (
      <Link href={`/issues/${issue.id}`} className="block rounded-2xl border border-stone-200 bg-white p-3 shadow-soft transition hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
        <div className="flex gap-3">
          {issue.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={issue.photoUrl} alt={lang === 'bn' ? issue.title : issue.titleEn} className="h-20 w-20 shrink-0 rounded-xl object-cover" loading="lazy" />
          ) : (
              <span className="flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand-200 bg-brand-50 text-brand-700">
            <CategoryIcon size={26} aria-hidden />
            <span className="text-[10px] font-bold uppercase tracking-wide text-brand-600">{t('noPhoto')}</span>
          </span>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[15px] font-bold text-stone-900">{lang === 'bn' ? issue.title : issue.titleEn}</h3>
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-stone-500">
              <MapPin size={12} aria-hidden />{tx(issue.address, issue.addressEn)} · {formatDistance(dist, lang)} · {timeAgo(issue.createdAt, lang)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <CategoryBadge category={issue.category} lang={lang} />
              <SeverityBadge severity={issue.severity} label={t(sevKey)} />
              <StatusBadge status={issue.status} label={t(statusKey)} />
              <span className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-brand-800">
              <ThumbsUp size={14} aria-hidden />{num(upvotes)}
                <MessageCircle size={14} className="ml-1" aria-hidden />{num(commentCount)}
            </span>
            </div>
          </div>
        </div>
      </Link>
  );
}
