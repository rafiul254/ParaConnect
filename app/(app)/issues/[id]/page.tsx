'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, ThumbsUp, MapPin, Printer, Copy, Send,
  Clock, CheckCircle2, Loader2, CheckCheck, User,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { Button, Card, Input, Label, Select, Avatar, StatusBadge, SeverityBadge, CategoryBadge, EmptyState, SectionTitle } from '@/components/ui';
import { timeAgo, formatDate, distanceM, formatDistance } from '@/lib/utils';
import type { IssueStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

const STATUS_ICON: Record<IssueStatus, typeof Clock> = {
  reported: Clock, acknowledged: CheckCircle2, in_progress: Loader2, resolved: CheckCheck,
};
const STATUS_KEY: Record<IssueStatus, 'stReported' | 'stAcknowledged' | 'stInProgress' | 'stResolved'> = {
  reported: 'stReported', acknowledged: 'stAcknowledged', in_progress: 'stInProgress', resolved: 'stResolved',
};
const SEV_KEY = { low: 'sevLow', medium: 'sevMedium', high: 'sevHigh' } as const;

export default function IssueDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const { state, user, t, tx, toggleUpvote, addComment, setIssueStatus, toast, num } = useStore();
  const lang = state.lang;
  const [comment, setComment] = useState('');
  // The letter opens in the language the person is using; the toggle can still show the other one
  const [complaintLang, setComplaintLang] = useState<'bn' | 'en'>(lang);
  useEffect(() => { setComplaintLang(lang); }, [lang]);
  const [newStatus, setNewStatus] = useState<IssueStatus>('acknowledged');
  const [statusNote, setStatusNote] = useState('');

  const issue = state.issues.find((i) => i.id === id);
  const logs = useMemo(
    () => state.statusLogs.filter((l) => l.issueId === id).sort((a, b) => +new Date(a.changedAt) - +new Date(b.changedAt)),
    [state.statusLogs, id],
  );
  const comments = useMemo(
    () => state.comments.filter((c) => c.issueId === id).sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)),
    [state.comments, id],
  );

  if (!issue) {
    return (
      <div className="space-y-4">
        <BackLink />
        <EmptyState message={t('noIssues')} />
      </div>
    );
  }

  const upvoted = user ? (state.upvotes[issue.id] ?? []).includes(user.id) : false;
  const upvoteCount = state.upvotes[issue.id]?.length ?? 0;
  const reporter = state.users.find((u) => u.id === issue.reporterId);
  const complaintText = complaintLang === 'bn' ? issue.complaintBn : issue.complaintEn;
  const authority = complaintLang === 'bn' ? issue.authorityBn : issue.authorityEn;

  const copyComplaint = async () => {
    if (!complaintText) return;
    try {
      await navigator.clipboard.writeText(complaintText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = complaintText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast('toastCopied');
  };

  const printComplaint = () => {
    if (!complaintText) return;
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(
      `<html><head><title>${lang === 'bn' ? issue.title : issue.titleEn}</title><style>body{font-family:sans-serif;padding:32px;line-height:1.8;white-space:pre-wrap;max-width:700px;margin:auto}</style></head><body>${complaintText.replace(/</g, '&lt;')}</body></html>`,
    );
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <div className="space-y-5">
      <BackLink />

      <Card className="overflow-hidden p-0">
        {issue.photoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={issue.photoUrl} alt={lang === 'bn' ? issue.title : issue.titleEn} className="h-56 w-full object-cover" />
        )}
        <div className="p-4">
          <h1 className="text-xl font-bold text-stone-900">{lang === 'bn' ? issue.title : issue.titleEn}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <CategoryBadge category={issue.category} lang={lang} />
            <SeverityBadge severity={issue.severity} label={t(SEV_KEY[issue.severity])} />
            <StatusBadge status={issue.status} label={t(STATUS_KEY[issue.status])} />
          </div>
          <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-stone-700">
            {lang === 'bn' ? issue.description : issue.descriptionEn}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1"><User size={13} aria-hidden />{t('reportedBy')}: {reporter ? (lang === 'bn' ? reporter.name : reporter.nameEn) : '—'}</span>
            <span className="inline-flex items-center gap-1"><MapPin size={13} aria-hidden />{tx(issue.address, issue.addressEn)} · {formatDistance(distanceM(23.8223, 90.3654, issue.lat, issue.lng), lang)}</span>
            <span>{formatDate(issue.createdAt, lang)} · {timeAgo(issue.createdAt, lang)}</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant={upvoted ? 'secondary' : 'primary'} onClick={() => toggleUpvote(issue.id)} aria-pressed={upvoted}>
              <ThumbsUp size={16} aria-hidden />{t('upvote')} · {num(upvoteCount)}
            </Button>
            <Button variant="secondary" onClick={printComplaint} disabled={!complaintText}>
              <Printer size={16} aria-hidden />{t('exportPdf')}
            </Button>
            <Button variant="secondary" onClick={copyComplaint} disabled={!complaintText}>
              <Copy size={16} aria-hidden />{t('copyComplaint')}
            </Button>
          </div>
        </div>
      </Card>

      {user?.role === 'moderator' && (
        <Card className="p-4">
          <SectionTitle>{t('changeStatus')}</SectionTitle>
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-40 flex-1">
              <Label htmlFor="status">{t('filterStatus')}</Label>
              <Select id="status" value={newStatus} onChange={(e) => setNewStatus(e.target.value as IssueStatus)}>
                <option value="reported">{t('stReported')}</option>
                <option value="acknowledged">{t('stAcknowledged')}</option>
                <option value="in_progress">{t('stInProgress')}</option>
                <option value="resolved">{t('stResolved')}</option>
              </Select>
            </div>
            <div className="min-w-40 flex-1">
              <Label htmlFor="note">{t('statusNote')}</Label>
              <Input id="note" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} />
            </div>
            <Button onClick={() => { setIssueStatus(issue.id, newStatus, statusNote || undefined); setStatusNote(''); }}>
              {t('save')}
            </Button>
          </div>
        </Card>
      )}

      <section>
        <SectionTitle>{t('statusTimeline')}</SectionTitle>
        <Card className="p-4">
          <ol className="relative space-y-5 border-l-2 border-stone-200 pl-6">
            {logs.map((l) => {
              const Icon = STATUS_ICON[l.status];
              const who = state.users.find((u) => u.id === l.changedBy);
              return (
                <li key={l.id} className="relative">
                  <span className="absolute -left-[37px] flex h-6 w-6 items-center justify-center rounded-full bg-brand-700 text-white">
                    <Icon size={13} aria-hidden />
                  </span>
                  <p className="text-sm font-bold text-stone-900">{t(STATUS_KEY[l.status])}</p>
                  <p className="text-xs text-stone-500">
                    {who ? (lang === 'bn' ? who.name : who.nameEn) : ''} · {timeAgo(l.changedAt, lang)}
                  </p>
                  {(l.note || l.noteEn) && <p className="mt-0.5 text-sm text-stone-600">{tx(l.note, l.noteEn)}</p>}
                </li>
              );
            })}
          </ol>
        </Card>
      </section>

      {complaintText && (
        <section>
          <SectionTitle>{t('aiComplaint')}</SectionTitle>
          <Card className="p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-stone-500">{t('authority')}:</span>
              <span className="text-sm font-bold text-stone-900">{authority}</span>
              <div className="ml-auto flex rounded-xl border border-stone-200 p-1">
                <button onClick={() => setComplaintLang('bn')} aria-pressed={complaintLang === 'bn'} className={cn('rounded-lg px-3 py-1 text-xs font-bold', complaintLang === 'bn' ? 'bg-brand-700 text-white' : 'text-stone-600')}>{t('complaintBn')}</button>
                <button onClick={() => setComplaintLang('en')} aria-pressed={complaintLang === 'en'} className={cn('rounded-lg px-3 py-1 text-xs font-bold', complaintLang === 'en' ? 'bg-brand-700 text-white' : 'text-stone-600')}>{t('complaintEn')}</button>
              </div>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-cream p-4 font-sans text-sm leading-relaxed text-stone-800">{complaintText}</pre>
          </Card>
        </section>
      )}

      <section>
        <SectionTitle>{t('comments')} ({num(comments.length)})</SectionTitle>
        <div className="space-y-3">
          {comments.map((c) => {
            const author = state.users.find((u) => u.id === c.userId);
            return (
              <Card key={c.id} className="flex gap-3 p-3.5">
                <Avatar name={author ? (lang === 'bn' ? author.name : author.nameEn) : '?'} color={author?.avatarColor} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-stone-800">{author ? (lang === 'bn' ? author.name : author.nameEn) : ''} <span className="font-normal text-stone-400">· {timeAgo(c.createdAt, lang)}</span></p>
                  <p className="mt-0.5 text-sm text-stone-700">{tx(c.body, c.bodyEn)}</p>
                </div>
              </Card>
            );
          })}
          <form
            className="flex gap-2"
            onSubmit={(e) => { e.preventDefault(); if (comment.trim()) { addComment(issue.id, comment.trim()); setComment(''); } }}
          >
            <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('addComment')} aria-label={t('addComment')} className="flex-1" />
            <Button type="submit" size="sm" aria-label={t('commentBtn')}><Send size={16} aria-hidden /></Button>
          </form>
        </div>
      </section>

      {issue.resolvedPhotoUrl && (
        <section>
          <SectionTitle>{t('resolvedPhoto')}</SectionTitle>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={issue.resolvedPhotoUrl} alt={t('resolvedPhoto')} className="w-full rounded-2xl object-cover" />
        </section>
      )}
    </div>
  );
}

function BackLink() {
  const { t } = useStore();
  return (
    <Link href="/issues" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-800 hover:underline">
      <ArrowLeft size={16} aria-hidden />{t('back')}
    </Link>
  );
}
