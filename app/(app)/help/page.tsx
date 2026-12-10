'use client';

import { useMemo, useState } from 'react';
import {
  HelpCircle,
  Megaphone, Trophy, Send, CheckCheck, Inbox, Star,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { HELP_TYPES, URGENCIES } from '@/lib/constants';
import { Button, Card, Input, Label, Select, Textarea, Badge, EmptyState, Avatar } from '@/components/ui';
import { timeAgo, uid, cn } from '@/lib/utils';
import type { HelpType, Urgency } from '@/lib/types';

type Tab = 'requests' | 'offers' | 'notices' | 'leaderboard';

const URG_STYLE: Record<Urgency, string> = {
  low: 'bg-stone-100 text-stone-700', medium: 'bg-amber-100 text-amber-900', high: 'bg-red-100 text-red-900',
};

export default function HelpPage() {
  const { state, user, t, tx, addHelpRequest, respondHelp, fulfillHelp, addNotice, num } = useStore();
  const lang = state.lang;
  const [tab, setTab] = useState<Tab>('requests');

  const [title, setTitle] = useState('');
  const [type, setType] = useState<HelpType>('other');
  const [urgency, setUrgency] = useState<Urgency>('medium');
  const [desc, setDesc] = useState('');

  const [respText, setRespText] = useState<Record<string, string>>({});

  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticePinned, setNoticePinned] = useState(false);

  const sortedRequests = useMemo(
    () => [...state.helpRequests].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)),
    [state.helpRequests],
  );
  const sortedNotices = useMemo(
    () => [...state.notices].sort((a, b) => Number(b.pinned) - Number(a.pinned) || +new Date(b.createdAt) - +new Date(a.createdAt)),
    [state.notices],
  );
  const leaderboard = useMemo(
    () => [...state.users].sort((a, b) => b.helperPoints - a.helperPoints).slice(0, 5),
    [state.users],
  );
  const volunteers = useMemo(
    () => [...state.users].filter((u) => u.helperPoints >= 45).sort((a, b) => b.helperPoints - a.helperPoints),
    [state.users],
  );

  const submitRequest = () => {
    if (!user || !title.trim() || !desc.trim()) return;
    addHelpRequest({
      id: uid(), paraId: user.paraId, requesterId: user.id,
      type, title, titleEn: title,
      // free text stays in the language it was written in (never machine-guessed)
      description: state.lang === 'bn' ? desc : '', descriptionEn: state.lang === 'en' ? desc : '',
      urgency, status: 'open', createdAt: new Date().toISOString(),
    });
    setTitle(''); setDesc('');
  };

  const submitNotice = () => {
    if (!user || !noticeTitle.trim() || !noticeBody.trim()) return;
    addNotice({
      id: uid(), paraId: user.paraId, authorId: user.id,
      title: noticeTitle, titleEn: noticeTitle, body: noticeBody, bodyEn: noticeBody,
      pinned: noticePinned, createdAt: new Date().toISOString(),
    });
    setNoticeTitle(''); setNoticeBody(''); setNoticePinned(false);
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: 'requests', label: t('requests') },
    { id: 'offers', label: t('offers') },
    { id: 'notices', label: t('notices') },
    { id: 'leaderboard', label: t('leaderboard') },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-stone-900">{t('helpTitle')}</h1>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={t('helpTitle')}>
        {tabs.map((tb) => (
          <button
            key={tb.id} role="tab" aria-selected={tab === tb.id}
            onClick={() => setTab(tb.id)}
            className={cn('rounded-full px-3.5 py-2 text-sm font-bold', tab === tb.id ? 'bg-brand-700 text-white' : 'bg-white text-stone-600 shadow-soft hover:bg-stone-50')}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {tab === 'requests' && (
        <div className="space-y-4">
          <Card className="space-y-3 p-4">
            <h2 className="text-sm font-bold text-stone-900">{t('newRequest')}</h2>
            <div>
              <Label htmlFor="ht">{t('requestTitle')}</Label>
              <Input id="ht" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="htype">{t('alertType')}</Label>
                <Select id="htype" value={type} onChange={(e) => setType(e.target.value as HelpType)}>
                  {HELP_TYPES.map((h) => <option key={h.id} value={h.id}>{lang === 'bn' ? h.bn : h.en}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="hurg">{t('urgency')}</Label>
                <Select id="hurg" value={urgency} onChange={(e) => setUrgency(e.target.value as Urgency)}>
                  {URGENCIES.map((u) => <option key={u.id} value={u.id}>{lang === 'bn' ? u.bn : u.en}</option>)}
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="hd">{t('description')}</Label>
              <Textarea id="hd" value={desc} onChange={(e) => setDesc(e.target.value)} />
            </div>
            <Button onClick={submitRequest} disabled={!title.trim() || !desc.trim()}>{t('newRequest')}</Button>
          </Card>

          {sortedRequests.length === 0 && <EmptyState icon={Inbox} message={t('noRequests')} />}
          {sortedRequests.map((r) => {
            const ht = HELP_TYPES.find((h) => h.id === r.type);
            const requester = state.users.find((u) => u.id === r.requesterId);
            const responses = state.helpResponses.filter((x) => x.requestId === r.id);
            const Icon = ht?.icon ?? HelpCircle;
            const isMine = user?.id === r.requesterId;
            return (
              <Card key={r.id} className="p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                    <Icon size={20} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-stone-900">{lang === 'bn' ? r.title : r.titleEn}</p>
                    <p className="mt-0.5 text-sm text-stone-600">{tx(r.description, r.descriptionEn)}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Badge className="bg-stone-100 text-stone-800">{lang === 'bn' ? ht?.bn : ht?.en}</Badge>
                      <Badge className={URG_STYLE[r.urgency]}>{lang === 'bn' ? URGENCIES.find((u) => u.id === r.urgency)?.bn : URGENCIES.find((u) => u.id === r.urgency)?.en}</Badge>
                      <Badge className={r.status === 'fulfilled' ? 'bg-emerald-100 text-emerald-900' : 'bg-sky-100 text-sky-900'}>
                        {r.status === 'fulfilled' ? t('fulfilled') : t('open')}
                      </Badge>
                      <span className="text-xs text-stone-500">
                        {requester ? (lang === 'bn' ? requester.name : requester.nameEn) : ''} · {timeAgo(r.createdAt, lang)}
                      </span>
                    </div>
                  </div>
                </div>

                {responses.length > 0 && (
                  <div className="mt-3 space-y-2 border-t border-stone-100 pt-3">
                    <p className="text-xs font-bold text-stone-500">{t('responses')} ({num(responses.length)})</p>
                    {responses.map((resp) => {
                      const helper = state.users.find((u) => u.id === resp.helperId);
                      return (
                        <div key={resp.id} className="flex items-start gap-2.5">
                          <Avatar name={helper ? (lang === 'bn' ? helper.name : helper.nameEn) : '?'} color={helper?.avatarColor} size="sm" />
                          <div>
                            <p className="text-xs font-bold text-stone-800">{helper ? (lang === 'bn' ? helper.name : helper.nameEn) : ''}</p>
                            <p className="text-sm text-stone-700">{tx(resp.message, resp.messageEn)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {r.status === 'open' && !isMine && (
                  <form
                    className="mt-3 flex gap-2 border-t border-stone-100 pt-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const msg = (respText[r.id] ?? '').trim();
                      if (msg) { respondHelp(r.id, msg); setRespText((p) => ({ ...p, [r.id]: '' })); }
                    }}
                  >
                    <Input value={respText[r.id] ?? ''} onChange={(e) => setRespText((p) => ({ ...p, [r.id]: e.target.value }))} placeholder={t('helpMessage')} aria-label={t('iCanHelp')} className="flex-1" />
                    <Button type="submit" size="sm" aria-label={t('sendResponse')}><Send size={16} aria-hidden /></Button>
                  </form>
                )}
                {r.status === 'open' && isMine && (
                  <div className="mt-3 border-t border-stone-100 pt-3">
                    <Button variant="secondary" size="sm" onClick={() => fulfillHelp(r.id)}>
                      <CheckCheck size={15} aria-hidden />{t('markFulfilled')}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'offers' && (
        <div className="space-y-3">
          <p className="text-sm text-stone-600">{t('offers')} — {t('topHelpers')}</p>
          {volunteers.map((v) => (
            <Card key={v.id} className="flex items-center gap-3 p-4">
              <Avatar name={lang === 'bn' ? v.name : v.nameEn} color={v.avatarColor} />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-stone-900">{lang === 'bn' ? v.name : v.nameEn}</p>
                <p className="text-xs text-stone-500">{t('helperBadge')} · {num(v.helperPoints)} {t('helperPoints')}</p>
              </div>
              <Badge className="bg-amber-100 text-amber-900"><Star size={12} aria-hidden />{num(v.helperPoints)}</Badge>
            </Card>
          ))}
        </div>
      )}

      {tab === 'notices' && (
        <div className="space-y-4">
          {user?.role === 'moderator' && (
            <Card className="space-y-3 p-4">
              <h2 className="text-sm font-bold text-stone-900">{t('postNotice')}</h2>
              <div>
                <Label htmlFor="nt">{t('noticeTitle')}</Label>
                <Input id="nt" value={noticeTitle} onChange={(e) => setNoticeTitle(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="nb">{t('noticeBody')}</Label>
                <Textarea id="nb" value={noticeBody} onChange={(e) => setNoticeBody(e.target.value)} />
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
                <input type="checkbox" checked={noticePinned} onChange={(e) => setNoticePinned(e.target.checked)} className="h-4 w-4 accent-brand-700" />
                {t('pin')}
              </label>
              <Button onClick={submitNotice} disabled={!noticeTitle.trim() || !noticeBody.trim()}>{t('postNotice')}</Button>
            </Card>
          )}
          {sortedNotices.length === 0 && <EmptyState icon={Megaphone} message={t('noNotices')} />}
          {sortedNotices.map((n) => {
            const author = state.users.find((u) => u.id === n.authorId);
            return (
              <Card key={n.id} className={cn('p-4', n.pinned && 'border-amber-300 bg-amber-50/50')}>
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                    <Megaphone size={20} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-stone-900">{lang === 'bn' ? n.title : n.titleEn}</p>
                    <p className="mt-0.5 text-sm text-stone-600">{lang === 'bn' ? n.body : n.bodyEn}</p>
                    <p className="mt-1 text-xs text-stone-500">
                      {author ? (lang === 'bn' ? author.name : author.nameEn) : ''} · {timeAgo(n.createdAt, lang)}
                      {n.pinned && <Badge className="ml-2 bg-amber-200 text-amber-900">{t('pinned')}</Badge>}
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'leaderboard' && (
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-stone-600">
            <Trophy size={16} className="text-amber-600" aria-hidden />{t('topHelpers')}
          </p>
          {leaderboard.map((u, i) => (
            <Card key={u.id} className={cn('flex items-center gap-3 p-4', i === 0 && 'border-amber-300 bg-amber-50/60')}>
              <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold', i === 0 ? 'bg-amber-500 text-white' : 'bg-stone-100 text-stone-600')}>
                {i + 1}
              </span>
              <Avatar name={lang === 'bn' ? u.name : u.nameEn} color={u.avatarColor} />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-stone-900">{lang === 'bn' ? u.name : u.nameEn}</p>
                <p className="text-xs text-stone-500">{num(u.helperPoints)} {t('helperPoints')}</p>
              </div>
              {i === 0 && <Trophy size={18} className="text-amber-600" aria-hidden />}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
