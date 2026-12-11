'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import {
  Siren, Phone, CheckCircle2, AlertTriangle, Clock, HeartHandshake,
  Package,
  ShieldAlert, UserCheck, Plus, MapPin, Check, X,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { ALERT_TYPES, RESOURCE_TYPES, EMERGENCY_CONTACTS, PARA } from '@/lib/constants';
import { Button, Card, Input, Label, Select, Textarea, Badge, SectionTitle, Avatar, EmptyState } from '@/components/ui';
import { timeAgo, timeUntil, formatDistance, isEscalated, uid, cn } from '@/lib/utils';
import type { AlertType, Severity, ResourceType, CheckinStatus } from '@/lib/types';

const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });

const SEV_STYLE: Record<Severity, string> = {
  low: 'bg-stone-100 text-stone-700', medium: 'bg-amber-100 text-amber-900', high: 'bg-red-100 text-red-900',
};

export default function SafetyPage() {
  // useSearchParams needs a Suspense boundary for static prerendering
  return <Suspense fallback={null}><SafetyInner /></Suspense>;
}

function SafetyInner() {
  const {
    state, user, liveAlerts, activeAlerts, hiddenAlertCount, t, tx, num, postAlert, toggleAlertSafe, dismissAlert, restoreAlerts, deactivateAlert,
    updateCheckin, markOk, setWatchEnabled, addBuddy, addResource, toggleResource,
  } = useStore();
  const lang = state.lang;
  const params = useSearchParams();
  const alertParam = params.get('alert');
  const [focusKey, setFocusKey] = useState<string | null>(null);

  const [aTitle, setATitle] = useState('');
  const [aType, setAType] = useState<AlertType>('waterlogging');
  const [aSeverity, setASeverity] = useState<Severity>('medium');
  const [aDesc, setADesc] = useState('');
  const [aRadius, setARadius] = useState('300');
  const [aHours, setAHours] = useState('24');

  const [rType, setRType] = useState<ResourceType>('first_aid');
  const [rDesc, setRDesc] = useState('');

  const [buddyId, setBuddyId] = useState('');

  const myCheckins = useMemo(() => {
    if (!user) return [];
    return state.checkins
        .filter((c) => c.buddyId === user.id && liveAlerts.some((a) => a.id === c.alertId))
        .sort((a, b) => +new Date(a.updatedAt) - +new Date(b.updatedAt));
  }, [state.checkins, liveAlerts, user]);

  const mapMarkers = useMemo(() => [
    ...activeAlerts.map((a) => ({ id: `a:${a.id}`, lat: a.lat, lng: a.lng, title: `${tx(a.title, a.titleEn)} — ${num((state.alertConfirmations[a.id] ?? []).length)} ${t('confirmed')}`, color: '#DC2626', pulse: true })),
    ...state.resources.filter((r) => r.available).map((r) => ({
      id: `r:${r.id}`, lat: r.lat, lng: r.lng,
      title: `${lang === 'bn' ? (RESOURCE_TYPES.find((x) => x.id === r.type)?.bn ?? '') : (RESOURCE_TYPES.find((x) => x.id === r.type)?.en ?? '')}`,
      color: '#0F5C45',
    })),
  ], [activeAlerts, state.resources, state.alertConfirmations, lang, tx, num, t]);
  const mapCircles = useMemo(() => activeAlerts.map((a) => ({ lat: a.lat, lng: a.lng, radiusM: a.radiusM, color: '#DC2626' })), [activeAlerts]);
  const focus = useMemo(() => {
    if (!focusKey) return null;
    const m = mapMarkers.find((x) => x.id === focusKey);
    return m ? { lat: m.lat, lng: m.lng, zoom: 16, key: focusKey } : null;
  }, [focusKey, mapMarkers]);

  const showOnMap = (alertId: string) => {
    setFocusKey(`a:${alertId}`);
    document.getElementById('alert-map')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (!alertParam) return;
    setFocusKey(`a:${alertParam}`);
    const t = window.setTimeout(() => document.getElementById('alert-map')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    return () => window.clearTimeout(t);
  }, [alertParam]);

  const myWatch = user ? state.watch.find((w) => w.userId === user.id) : undefined;
  const myBuddies = user ? state.buddies.filter((b) => b.watchUserId === user.id) : [];
  const buddyCandidates = state.users.filter(
      (u) => u.id !== user?.id && !myBuddies.some((b) => b.buddyId === u.id),
  );

  const submitAlert = () => {
    if (!user || !aTitle.trim() || !aDesc.trim()) return;
    postAlert({
      id: uid(), paraId: PARA.id, authorId: user.id,
      type: aType, severity: aSeverity,
      title: aTitle, titleEn: aTitle, description: aDesc, descriptionEn: aDesc,
      lat: PARA.centerLat + 0.003, lng: PARA.centerLng + 0.002,
      radiusM: Number(aRadius) || 300,
      expiresAt: new Date(Date.now() + (Number(aHours) || 24) * 3600000).toISOString(),
      isActive: true, createdAt: new Date().toISOString(),
    });
    setATitle(''); setADesc('');
  };

  const submitResource = () => {
    if (!user || !rDesc.trim()) return;
    addResource({
      id: uid(), paraId: PARA.id, ownerId: user.id,
      type: rType, description: rDesc, descriptionEn: rDesc,
      available: true, lat: PARA.centerLat, lng: PARA.centerLng,
    });
    setRDesc('');
  };

  const setCheckin = (id: string, status: CheckinStatus) => updateCheckin(id, status);

  return (
      <div className="space-y-8">
        <h1 className="text-2xl font-bold text-stone-900">{t('safetyTitle')}</h1>

        <section id="alert-map" className="scroll-mt-24">
          <SectionTitle>{t('alertMapTitle')}</SectionTitle>
          <MapView
              markers={mapMarkers}
              circles={mapCircles}
              center={[PARA.centerLat, PARA.centerLng]}
              zoom={15}
              height={320}
              fit
              focus={focus}
              label={t('alertMapTitle')}
          />
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600">
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-red-600" aria-hidden />{t('legendAlert')}</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-brand-700" aria-hidden />{t('legendResource')}</span>
          </p>
        </section>

        <section>
          <SectionTitle>{t('activeAlerts')}</SectionTitle>
          {activeAlerts.length === 0 && <EmptyState icon={ShieldAlert} message={t('noAlerts2')} />}
          {hiddenAlertCount > 0 && (
              <p className="mb-3 text-sm text-stone-600">
                {num(hiddenAlertCount)} {t('hiddenAlerts')} ·{' '}
                <button onClick={restoreAlerts} className="font-bold text-brand-700 underline decoration-amber-500 decoration-2 underline-offset-4">{t('showHiddenAlerts')}</button>
              </p>
          )}
          <div className="space-y-3">
            {activeAlerts.map((a) => {
              const at = ALERT_TYPES.find((x) => x.id === a.type);
              const Icon = at?.icon ?? Siren;
              const confirmed = user ? (state.alertConfirmations[a.id] ?? []).includes(user.id) : false;
              return (
                  <Card key={a.id} className="border-red-200 p-4">
                    <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
                    <Icon size={20} aria-hidden />
                  </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-bold text-stone-900">{lang === 'bn' ? a.title : a.titleEn}</p>
                          <Badge className={SEV_STYLE[a.severity]}>{lang === 'bn' ? ALERT_TYPES.find((x) => x.id === a.type)?.bn : ALERT_TYPES.find((x) => x.id === a.type)?.en}</Badge>
                        </div>
                        <p className="mt-0.5 text-sm text-stone-600">{lang === 'bn' ? a.description : a.descriptionEn}</p>
                        <p className="mt-1 text-xs text-stone-500">
                          {timeAgo(a.createdAt, lang)} · {t('radiusShort')} {formatDistance(a.radiusM, lang)} · {t('expires')} {timeUntil(a.expiresAt, lang)}
                        </p>
                        <p className="mt-1 text-xs text-stone-500">
                          {num((state.alertConfirmations[a.id] ?? []).length)} {t('confirmed')}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" variant="secondary" onClick={() => showOnMap(a.id)}><MapPin size={14} aria-hidden />{t('showOnMap')}</Button>
                      <Button size="sm" variant={confirmed ? 'ghost' : 'secondary'} onClick={() => toggleAlertSafe(a.id)} aria-pressed={confirmed}>
                        {confirmed ? <><Check size={14} aria-hidden />{t('youAreSafe')} · {t('undoSafe')}</> : t('confirmSafe')}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => dismissAlert(a.id)}><X size={14} aria-hidden />{t('removeFromMap')}</Button>
                      {(user?.role === 'moderator' || user?.id === a.authorId) && (
                          <Button size="sm" variant="ghost" onClick={() => deactivateAlert(a.id)}>{t('endForEveryone')}</Button>
                      )}
                    </div>
                  </Card>
              );
            })}
          </div>
        </section>

        <section>
          <SectionTitle>{t('postAlertTitle')}</SectionTitle>
          <Card className="space-y-3 p-4">
            <div>
              <Label htmlFor="at">{t('alertTitle')}</Label>
              <Input id="at" value={aTitle} onChange={(e) => setATitle(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="aty">{t('alertType')}</Label>
                <Select id="aty" value={aType} onChange={(e) => setAType(e.target.value as AlertType)}>
                  {ALERT_TYPES.map((x) => <option key={x.id} value={x.id}>{lang === 'bn' ? x.bn : x.en}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="asev">{t('severity')}</Label>
                <Select id="asev" value={aSeverity} onChange={(e) => setASeverity(e.target.value as Severity)}>
                  <option value="low">{t('sevLow')}</option>
                  <option value="medium">{t('sevMedium')}</option>
                  <option value="high">{t('sevHigh')}</option>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="ad">{t('alertDesc')}</Label>
              <Textarea id="ad" value={aDesc} onChange={(e) => setADesc(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="ar">{t('radius')}</Label>
                <Input id="ar" type="number" min={50} max={5000} value={aRadius} onChange={(e) => setARadius(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="ah">{t('expiresInHours')}</Label>
                <Input id="ah" type="number" min={1} max={72} value={aHours} onChange={(e) => setAHours(e.target.value)} />
              </div>
            </div>
            <Button variant="danger" onClick={submitAlert} disabled={!aTitle.trim() || !aDesc.trim()}>
              <Siren size={16} aria-hidden />{t('postAlertTitle')}
            </Button>
          </Card>
        </section>

        {myCheckins.length > 0 && (
            <section>
              <SectionTitle>
                <span className="inline-flex items-center gap-1.5"><UserCheck size={18} className="text-brand-700" aria-hidden />{t('checkinTitle')}</span>
              </SectionTitle>
              <p className="mb-3 text-sm text-stone-600">{t('checkinSub')}</p>
              <div className="space-y-3">
                {myCheckins.map((c) => {
                  const watchUser = state.users.find((u) => u.id === c.watchUserId);
                  const watch = state.watch.find((w) => w.userId === c.watchUserId);
                  const alert = state.alerts.find((a) => a.id === c.alertId);
                  const escalated = c.status === 'pending' && isEscalated(c.updatedAt);
                  return (
                      <Card key={c.id} className={cn('p-4', escalated && 'border-red-300 bg-red-50/40')}>
                        <div className="flex items-start gap-3">
                          <Avatar name={watchUser ? (lang === 'bn' ? watchUser.name : watchUser.nameEn) : '?'} color={watchUser?.avatarColor} />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-stone-900">{watchUser ? (lang === 'bn' ? watchUser.name : watchUser.nameEn) : ''}</p>
                            <p className="text-xs text-stone-500">
                              {t('approxArea')}: {watch ? tx(watch.approximateArea, watch.approximateAreaEn) : '—'} · {alert ? (lang === 'bn' ? alert.title : alert.titleEn) : ''}
                            </p>
                            {(c.note || c.noteEn) && <p className="mt-1 text-sm text-stone-600">{tx(c.note, c.noteEn)}</p>}
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {c.status === 'pending' && <Badge className="bg-amber-100 text-amber-900"><Clock size={12} aria-hidden />{t('pending')}</Badge>}
                              {c.status === 'ok' && <Badge className="bg-emerald-100 text-emerald-900"><CheckCircle2 size={12} aria-hidden />{t('iChecked')}</Badge>}
                              {c.status === 'needs_help' && <Badge className="bg-red-100 text-red-900"><AlertTriangle size={12} aria-hidden />{t('needHelp')}</Badge>}
                              {c.status === 'unreachable' && <Badge className="bg-stone-200 text-stone-700"><Clock size={12} aria-hidden />{t('couldntReach')}</Badge>}
                              {escalated && <Badge className="bg-red-600 text-white">{t('escalated')}</Badge>}
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          <Button size="sm" variant="secondary" onClick={() => setCheckin(c.id, 'ok')}>
                            <CheckCircle2 size={14} aria-hidden />{t('iChecked')}
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => setCheckin(c.id, 'needs_help')}>
                            <AlertTriangle size={14} aria-hidden />{t('needHelp')}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setCheckin(c.id, 'unreachable')}>
                            <Clock size={14} aria-hidden />{t('couldntReach')}
                          </Button>
                        </div>
                      </Card>
                  );
                })}
              </div>
            </section>
        )}

        <section>
          <SectionTitle>
            <span className="inline-flex items-center gap-1.5"><HeartHandshake size={18} className="text-brand-700" aria-hidden />{t('myWatch')}</span>
          </SectionTitle>
          <Card className="space-y-4 p-4">
            <label className="flex items-center justify-between gap-3">
            <span>
              <span className="block text-sm font-bold text-stone-900">{t('needsCheckins')}</span>
              <span className="block text-xs text-stone-500">{myWatch?.needsCheckins ? t('watchOn') : t('watchOff')}</span>
            </span>
              <input
                  type="checkbox"
                  checked={Boolean(myWatch?.needsCheckins)}
                  onChange={(e) => setWatchEnabled(e.target.checked)}
                  className="h-6 w-6 accent-brand-700"
                  aria-label={t('needsCheckins')}
              />
            </label>

            {myWatch?.needsCheckins && (
                <>
                  <div className="flex flex-wrap items-center gap-3 rounded-xl bg-emerald-50 p-3">
                    <Button onClick={markOk} variant="amber" className="flex-1">
                      <HeartHandshake size={16} aria-hidden />{t('markOk')}
                    </Button>
                    <span className="text-xs text-stone-600">
                  {t('lastOk')}: {myWatch.lastOkAt ? timeAgo(myWatch.lastOkAt, lang) : '—'}
                </span>
                  </div>

                  <div>
                    <p className="mb-2 text-sm font-bold text-stone-900">{t('buddies')}</p>
                    {myBuddies.length === 0 && <p className="text-sm text-stone-500">{t('empty')}</p>}
                    <div className="space-y-2">
                      {myBuddies.map((b) => {
                        const buddy = state.users.find((u) => u.id === b.buddyId);
                        return (
                            <div key={b.buddyId} className="flex items-center gap-2.5">
                              <Avatar name={buddy ? (lang === 'bn' ? buddy.name : buddy.nameEn) : '?'} color={buddy?.avatarColor} size="sm" />
                              <span className="text-sm font-semibold text-stone-800">{buddy ? (lang === 'bn' ? buddy.name : buddy.nameEn) : ''}</span>
                              <Badge className="bg-stone-100 text-stone-600">#{num(b.priority)}</Badge>
                            </div>
                        );
                      })}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Select value={buddyId} onChange={(e) => setBuddyId(e.target.value)} aria-label={t('selectBuddy')} className="flex-1">
                        <option value="">{t('selectBuddy')}</option>
                        {buddyCandidates.map((u) => (
                            <option key={u.id} value={u.id}>{lang === 'bn' ? u.name : u.nameEn}</option>
                        ))}
                      </Select>
                      <Button size="sm" onClick={() => { if (user && buddyId) { addBuddy(user.id, buddyId); setBuddyId(''); } }} disabled={!buddyId}>
                        <Plus size={15} aria-hidden />{t('addBuddy')}
                      </Button>
                    </div>
                  </div>
                </>
            )}
          </Card>
        </section>

        <section>
          <SectionTitle>{t('resources')}</SectionTitle>
          <div className="space-y-3">
            {state.resources.map((r) => {
              const rt = RESOURCE_TYPES.find((x) => x.id === r.type);
              const Icon = rt?.icon ?? Package;
              const owner = state.users.find((u) => u.id === r.ownerId);
              return (
                  <Card key={r.id} className="flex items-start gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                  <Icon size={20} aria-hidden />
                </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-stone-900">{lang === 'bn' ? rt?.bn : rt?.en}</p>
                      <p className="text-sm text-stone-600">{lang === 'bn' ? r.description : r.descriptionEn}</p>
                      <p className="mt-0.5 text-xs text-stone-500">{owner ? (lang === 'bn' ? owner.name : owner.nameEn) : ''}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <Badge className={r.available ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-200 text-stone-600'}>
                        {r.available ? t('available') : t('unavailable' as never)}
                      </Badge>
                      {user?.id === r.ownerId && (
                          <button onClick={() => toggleResource(r.id)} className="text-xs font-bold text-brand-700 hover:underline">
                            {r.available ? t('deactivate') : t('active')}
                          </button>
                      )}
                    </div>
                  </Card>
              );
            })}
          </div>
          <Card className="mt-3 space-y-3 p-4">
            <h3 className="text-sm font-bold text-stone-900">{t('addResource')}</h3>
            <div>
              <Label htmlFor="rt">{t('alertType')}</Label>
              <Select id="rt" value={rType} onChange={(e) => setRType(e.target.value as ResourceType)}>
                {RESOURCE_TYPES.map((x) => <option key={x.id} value={x.id}>{lang === 'bn' ? x.bn : x.en}</option>)}
              </Select>
            </div>
            <div>
              <Label htmlFor="rd">{t('resourceDesc')}</Label>
              <Textarea id="rd" value={rDesc} onChange={(e) => setRDesc(e.target.value)} />
            </div>
            <Button onClick={submitResource} disabled={!rDesc.trim()}>{t('addResource')}</Button>
          </Card>
        </section>

        <section>
          <SectionTitle>{t('emergencyContacts')}</SectionTitle>
          <Card className="divide-y divide-stone-100 p-0">
            {EMERGENCY_CONTACTS.map((c) => {
              const dialable = !c.number.includes('X');
              return (
                  <div key={c.en} className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
                  <c.icon size={20} aria-hidden />
                </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-stone-900">{lang === 'bn' ? c.bn : c.en}</p>
                      <p className="text-xs text-stone-500" dir="ltr">{c.number}</p>
                    </div>
                    {dialable && (
                        <a href={`tel:${c.number.replace(/[^0-9]/g, '')}`} aria-label={`${lang === 'bn' ? c.bn : c.en} ${c.number}`} className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white hover:bg-red-700">
                          <Phone size={18} aria-hidden />
                        </a>
                    )}
                  </div>
              );
            })}
          </Card>
          <p className="mt-2 text-xs text-stone-500">{t('privacyNote')}</p>
        </section>
      </div>
  );
}
