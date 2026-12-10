'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Siren, AlertTriangle, Clock, ArrowRight } from 'lucide-react';
import { useStore } from '@/lib/store';
import { CATEGORIES } from '@/lib/constants';
import { Button, Card, SectionTitle, Select, Badge, BarChart, EmptyState } from '@/components/ui';
import { isEscalated, timeAgo } from '@/lib/utils';
import type { IssueStatus } from '@/lib/types';

const STATUS_KEY: Record<IssueStatus, 'stReported' | 'stAcknowledged' | 'stInProgress' | 'stResolved'> = {
  reported: 'stReported', acknowledged: 'stAcknowledged', in_progress: 'stInProgress', resolved: 'stResolved',
};

export default function ModeratorPage() {
  const { state, user, t, setIssueStatus, simulateEmergency, num } = useStore();
  const lang = state.lang;
  const [statusDraft, setStatusDraft] = useState<Record<string, IssueStatus>>({});

  const stats = useMemo(() => {
    const total = state.issues.length;
    const resolved = state.issues.filter((i) => i.status === 'resolved');
    const open = total - resolved.length;
    const resolveDays = resolved
      .filter((i) => i.resolvedAt)
      .map((i) => (+new Date(i.resolvedAt!) - +new Date(i.createdAt)) / 86400000);
    const avgResolve = resolveDays.length ? (resolveDays.reduce((a, b) => a + b, 0) / resolveDays.length).toFixed(1) : '—';
    return { total, open, resolved: resolved.length, avgResolve };
  }, [state.issues]);

  const byCategory = useMemo(
    () => CATEGORIES.map((c) => ({
      label: lang === 'bn' ? c.bn : c.en,
      value: state.issues.filter((i) => i.category === c.id).length,
      color: 'bg-brand-600',
    })),
    [state.issues, lang],
  );
  const byStatus = useMemo(
    () => (Object.keys(STATUS_KEY) as IssueStatus[]).map((s) => ({
      label: t(STATUS_KEY[s]),
      value: state.issues.filter((i) => i.status === s).length,
      color: s === 'resolved' ? 'bg-emerald-600' : s === 'reported' ? 'bg-amber-500' : 'bg-sky-600',
    })),
    [state.issues, t],
  );

  const escalated = useMemo(
    () => state.checkins.filter((c) => c.status === 'pending' && isEscalated(c.updatedAt)),
    [state.checkins],
  );
  const openIssues = useMemo(
    () => state.issues.filter((i) => i.status !== 'resolved').sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 8),
    [state.issues],
  );

  if (user?.role !== 'moderator') {
    return <EmptyState icon={AlertTriangle} message={t('navModerator')} />;
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-stone-900">{t('modTitle')}</h1>

      <Card className="border-red-200 bg-red-50/50 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-700">
            <Siren size={20} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-stone-900">{t('simulateEmergency')}</p>
            <p className="text-xs text-stone-600">{t('simulateHint')}</p>
          </div>
          <Button variant="danger" onClick={simulateEmergency}>{t('simulateEmergency')}</Button>
        </div>
      </Card>

      <section>
        <SectionTitle>{t('stats')}</SectionTitle>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: 'totalIssues', value: stats.total },
            { label: 'openIssues', value: stats.open },
            { label: 'resolvedIssues', value: stats.resolved },
            { label: 'totalUsers', value: state.users.length },
          ].map((s) => (
            <Card key={s.label} className="p-3.5 text-center">
              <p className="text-2xl font-bold text-stone-900">{num(s.value)}</p>
              <p className="text-[11px] text-stone-500">{t(s.label as never)}</p>
            </Card>
          ))}
        </div>
        <Card className="mt-3 flex items-center gap-3 p-4">
          <Clock size={20} className="text-brand-700" aria-hidden />
          <p className="text-sm text-stone-700">
            {t('avgResolve')}: <span className="font-bold text-stone-900">{num(stats.avgResolve)} {t('days')}</span>
          </p>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-bold text-stone-900">{t('issuesByCategory')}</h2>
          <BarChart data={byCategory} />
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-bold text-stone-900">{t('issuesByStatus')}</h2>
          <BarChart data={byStatus} />
        </Card>
      </section>

      <section>
        <SectionTitle>{t('escalatedCheckins')}</SectionTitle>
        {escalated.length === 0 ? (
          <EmptyState icon={Clock} message={t('noAlerts2')} />
        ) : (
          <div className="space-y-2">
            {escalated.map((c) => {
              const watchUser = state.users.find((u) => u.id === c.watchUserId);
              const buddy = state.users.find((u) => u.id === c.buddyId);
              const alert = state.alerts.find((a) => a.id === c.alertId);
              return (
                <Card key={c.id} className="border-red-200 p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-red-600 text-white">{t('escalated')}</Badge>
                    <span className="text-sm font-bold text-stone-900">{watchUser ? (lang === 'bn' ? watchUser.name : watchUser.nameEn) : ''}</span>
                    <span className="text-xs text-stone-500">
                      {t('buddies')}: {buddy ? (lang === 'bn' ? buddy.name : buddy.nameEn) : ''} · {timeAgo(c.updatedAt, lang)}
                    </span>
                    <span className="text-xs text-stone-500">{alert ? (lang === 'bn' ? alert.title : alert.titleEn) : ''}</span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <SectionTitle>{t('manageIssues')}</SectionTitle>
        <div className="space-y-2">
          {openIssues.map((i) => (
            <Card key={i.id} className="flex flex-wrap items-center gap-2 p-3.5">
              <Link href={`/issues/${i.id}`} className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-stone-900 hover:text-brand-800">{lang === 'bn' ? i.title : i.titleEn}</p>
                <p className="text-xs text-stone-500">{timeAgo(i.createdAt, lang)}</p>
              </Link>
              <Select
                value={statusDraft[i.id] ?? i.status}
                onChange={(e) => setStatusDraft((p) => ({ ...p, [i.id]: e.target.value as IssueStatus }))}
                aria-label={t('changeStatus')}
                className="w-auto"
              >
                <option value="reported">{t('stReported')}</option>
                <option value="acknowledged">{t('stAcknowledged')}</option>
                <option value="in_progress">{t('stInProgress')}</option>
                <option value="resolved">{t('stResolved')}</option>
              </Select>
              <Button size="sm" onClick={() => setIssueStatus(i.id, statusDraft[i.id] ?? i.status)}>{t('save')}</Button>
            </Card>
          ))}
        </div>
        <Link href="/green" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand-700 hover:underline">
          {t('editSchedule')}<ArrowRight size={14} aria-hidden />
        </Link>
      </section>
    </div>
  );
}
