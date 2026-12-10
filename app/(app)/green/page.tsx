'use client';

import { useMemo, useState } from 'react';
import {
  Trash2, Recycle, CalendarDays, Package, Sparkles, Loader2,
  TreePine, Gift, HandCoins, UtensilsCrossed, Check, Pencil,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { WEEKDAYS_BN, WEEKDAYS_EN, WASTE_TYPES } from '@/lib/constants';
import { Button, Card, Input, Label, Select, Textarea, SectionTitle, Badge, EmptyState, BarChart } from '@/components/ui';
import { aiWasteGuide } from '@/lib/ai';
import { formatDateTime, uid } from '@/lib/utils';
import type { ImpactType, ShareType } from '@/lib/types';

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first

export default function GreenPage() {
  const { state, user, t, tx, rsvp, addEvent, addImpact, addShareItem, claimItem, updateSchedule, num } = useStore();
  const lang = state.lang;

  const [wasteText, setWasteText] = useState('');
  const [wasteResult, setWasteResult] = useState<Awaited<ReturnType<typeof aiWasteGuide>> | null>(null);
  const [wasteLoading, setWasteLoading] = useState(false);

  const [driveTitle, setDriveTitle] = useState('');
  const [driveDesc, setDriveDesc] = useState('');
  const [driveDate, setDriveDate] = useState('');

  const [itemTitle, setItemTitle] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemType, setItemType] = useState<ShareType>('give');

  const [impactType, setImpactType] = useState<ImpactType>('waste_kg');
  const [impactValue, setImpactValue] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTime, setEditTime] = useState('');

  const totals = useMemo(() => {
    const sum = (type: ImpactType, userId?: string) =>
      state.impactLogs.filter((l) => l.type === type && (!userId || l.userId === userId)).reduce((a, l) => a + l.value, 0);
    return {
      wasteKg: sum('waste_kg'), trees: sum('trees'), cleanups: sum('cleanup'), items: sum('items_shared'),
      mine: { wasteKg: sum('waste_kg', user?.id), trees: sum('trees', user?.id), items: sum('items_shared', user?.id) },
    };
  }, [state.impactLogs, user]);

  const sortedEvents = useMemo(
    () => [...state.events].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt)),
    [state.events],
  );

  const runWasteGuide = async () => {
    if (!wasteText.trim()) return;
    setWasteLoading(true);
    setWasteResult(await aiWasteGuide(wasteText));
    setWasteLoading(false);
  };

  const createDrive = () => {
    if (!user || !driveTitle.trim() || !driveDate) return;
    addEvent({
      id: uid(), paraId: user.paraId, title: driveTitle, titleEn: driveTitle,
      description: driveDesc, descriptionEn: driveDesc,
      startsAt: new Date(driveDate).toISOString(),
      lat: 23.8223, lng: 90.3654, createdBy: user.id,
    });
    setDriveTitle(''); setDriveDesc(''); setDriveDate('');
  };

  const addItem = () => {
    if (!user || !itemTitle.trim()) return;
    addShareItem({
      id: uid(), paraId: user.paraId, ownerId: user.id,
      title: itemTitle, titleEn: itemTitle, description: itemDesc, descriptionEn: itemDesc,
      type: itemType, status: 'available', createdAt: new Date().toISOString(),
    });
    setItemTitle(''); setItemDesc('');
  };

  const logImpact = () => {
    const v = Number(impactValue);
    if (!v || v <= 0) return;
    addImpact(impactType, v);
    setImpactValue('');
  };

  const shareIcon = { give: Gift, lend: HandCoins, food: UtensilsCrossed } as const;
  const shareLabel = { give: 'give', lend: 'lend', food: 'food' } as const;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-stone-900">{t('greenTitle')}</h1>

      <section>
        <SectionTitle>{t('pickupSchedule')}</SectionTitle>
        <Card className="divide-y divide-stone-100 p-0">
          {WEEK_ORDER.map((wd) => {
            const rows = state.schedules.filter((s) => s.weekday === wd);
            if (rows.length === 0) return null;
            return (
              <div key={wd} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                <span className="w-28 shrink-0 text-sm font-bold text-stone-800">
                  {lang === 'bn' ? WEEKDAYS_BN[wd] : WEEKDAYS_EN[wd]}
                </span>
                <div className="flex flex-1 flex-wrap gap-2">
                  {rows.map((r) => {
                    const wt = WASTE_TYPES.find((w) => w.id === r.wasteType);
                    return (
                      <span key={r.id} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-900">
                        <Trash2 size={12} aria-hidden />{lang === 'bn' ? wt?.bn : wt?.en} · {tx(r.timeWindow, r.timeWindowEn)}
                        {user?.role === 'moderator' && (
                          editingId === r.id ? (
                            <span className="inline-flex items-center gap-1">
                              <input
                                value={editTime} onChange={(e) => setEditTime(e.target.value)}
                                className="w-28 rounded-md border border-stone-300 px-1.5 py-0.5 text-xs"
                                aria-label={t('editSchedule')}
                              />
                              <button onClick={() => { updateSchedule(r.id, editTime); setEditingId(null); }} aria-label={t('save')} className="text-brand-800"><Check size={13} aria-hidden /></button>
                            </span>
                          ) : (
                            <button onClick={() => { setEditingId(r.id); setEditTime(tx(r.timeWindow, r.timeWindowEn)); }} aria-label={t('edit')} className="text-brand-700"><Pencil size={12} aria-hidden /></button>
                          )
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </Card>
        <p className="mt-2 text-xs text-stone-500">
          {state.schedules.slice(0, 1).map((r) => (lang === 'bn' ? r.notes : r.notesEn)).join('')}
        </p>
      </section>

      <section>
        <SectionTitle>
          <span className="inline-flex items-center gap-1.5"><Sparkles size={18} className="text-brand-700" aria-hidden />{t('wasteGuide')}</span>
        </SectionTitle>
        <Card className="space-y-3 p-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input value={wasteText} onChange={(e) => setWasteText(e.target.value)} placeholder={t('wasteGuidePlaceholder')} className="flex-1" />
            <Button onClick={runWasteGuide} disabled={wasteLoading || !wasteText.trim()}>
              {wasteLoading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Recycle size={16} aria-hidden />}
              {t('wasteGuideBtn')}
            </Button>
          </div>
          {wasteResult && (
            <div className="space-y-2 rounded-xl bg-brand-50 p-4 text-sm">
              <p><span className="font-bold text-stone-900">{t('wasteType')}:</span> {lang === 'bn' ? wasteResult.typeBn : wasteResult.typeEn}</p>
              <p><span className="font-bold text-stone-900">{t('disposal')}:</span> {lang === 'bn' ? wasteResult.disposalBn : wasteResult.disposalEn}</p>
              <p><span className="font-bold text-stone-900">{t('reuseTips')}:</span> {lang === 'bn' ? wasteResult.tipsBn : wasteResult.tipsEn}</p>
            </div>
          )}
        </Card>
      </section>

      <section>
        <SectionTitle>{t('cleanups')}</SectionTitle>
        <div className="space-y-3">
          {sortedEvents.length === 0 && <EmptyState icon={CalendarDays} message={t('noDrives')} />}
          {sortedEvents.map((e) => {
            const going = state.rsvps[e.id]?.length ?? 0;
            const joined = user ? (state.rsvps[e.id] ?? []).includes(user.id) : false;
            const past = new Date(e.startsAt) < new Date();
            return (
              <Card key={e.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-stone-900">{lang === 'bn' ? e.title : e.titleEn}</p>
                    <p className="mt-0.5 text-sm text-stone-600">{lang === 'bn' ? e.description : e.descriptionEn}</p>
                    <p className="mt-1 text-xs text-stone-500">{formatDateTime(e.startsAt, lang)} · {going} {t('going')}</p>
                  </div>
                  {!past && (
                    <Button size="sm" variant={joined ? 'secondary' : 'primary'} onClick={() => rsvp(e.id)}>
                      {joined ? t('rsvped') : t('rsvp')}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
        <Card className="mt-3 space-y-3 p-4">
          <h3 className="text-sm font-bold text-stone-900">{t('createDrive')}</h3>
          <div>
            <Label htmlFor="dt">{t('driveTitle')}</Label>
            <Input id="dt" value={driveTitle} onChange={(e) => setDriveTitle(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="dd">{t('description')}</Label>
            <Textarea id="dd" value={driveDesc} onChange={(e) => setDriveDesc(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="dtime">{t('driveDate')}</Label>
            <Input id="dtime" type="datetime-local" value={driveDate} onChange={(e) => setDriveDate(e.target.value)} />
          </div>
          <Button onClick={createDrive} disabled={!driveTitle.trim() || !driveDate}>{t('createDrive')}</Button>
        </Card>
      </section>

      <section>
        <SectionTitle>{t('swapShare')}</SectionTitle>
        <div className="space-y-3">
          {state.shareItems.length === 0 && <EmptyState icon={Package} message={t('noItems')} />}
          {state.shareItems.map((item) => {
            const owner = state.users.find((u) => u.id === item.ownerId);
            const Icon = shareIcon[item.type];
            return (
              <Card key={item.id} className="flex items-start gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800"><Icon size={20} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-stone-900">{lang === 'bn' ? item.title : item.titleEn}</p>
                  <p className="text-sm text-stone-600">{lang === 'bn' ? item.description : item.descriptionEn}</p>
                  <p className="mt-1 text-xs text-stone-500">
                    {t(shareLabel[item.type] as never)} · {owner ? (lang === 'bn' ? owner.name : owner.nameEn) : ''}
                  </p>
                </div>
                {item.status === 'available' && user?.id !== item.ownerId ? (
                  <Button size="sm" onClick={() => claimItem(item.id)}>{t('claim')}</Button>
                ) : (
                  <Badge className={item.status === 'claimed' ? 'bg-stone-200 text-stone-600' : 'bg-emerald-100 text-emerald-900'}>
                    {item.status === 'claimed' ? t('claimed') : t('available')}
                  </Badge>
                )}
              </Card>
            );
          })}
        </div>
        <Card className="mt-3 space-y-3 p-4">
          <h3 className="text-sm font-bold text-stone-900">{t('addItem')}</h3>
          <div>
            <Label htmlFor="it">{t('shareTitle')}</Label>
            <Input id="it" value={itemTitle} onChange={(e) => setItemTitle(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="id2">{t('shareDesc')}</Label>
            <Textarea id="id2" value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="ity">{t('shareType')}</Label>
            <Select id="ity" value={itemType} onChange={(e) => setItemType(e.target.value as ShareType)}>
              <option value="give">{t('give')}</option>
              <option value="lend">{t('lend')}</option>
              <option value="food">{t('food')}</option>
            </Select>
          </div>
          <Button onClick={addItem} disabled={!itemTitle.trim()}>{t('addItem')}</Button>
        </Card>
      </section>

      <section>
        <SectionTitle>{t('impact')}</SectionTitle>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { icon: Recycle, value: totals.wasteKg, label: 'wasteKg' },
            { icon: TreePine, value: totals.trees, label: 'treesPlanted' },
            { icon: CalendarDays, value: totals.cleanups, label: 'cleanupsHeld' },
            { icon: Package, value: totals.items, label: 'itemsShared' },
          ].map((s) => (
            <Card key={s.label} className="p-3.5 text-center">
              <s.icon size={18} className="mx-auto text-brand-700" aria-hidden />
              <p className="mt-1.5 text-xl font-bold text-stone-900">{num(s.value)}</p>
              <p className="text-[11px] text-stone-500">{t(s.label as never)}</p>
            </Card>
          ))}
        </div>
        <Card className="mt-3 space-y-3 p-4">
          <h3 className="text-sm font-bold text-stone-900">{t('addImpact')}</h3>
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-36 flex-1">
              <Label htmlFor="it2">{t('impactType')}</Label>
              <Select id="it2" value={impactType} onChange={(e) => setImpactType(e.target.value as ImpactType)}>
                <option value="waste_kg">{t('wasteKg')}</option>
                <option value="trees">{t('treesPlanted')}</option>
                <option value="items_shared">{t('itemsShared')}</option>
                <option value="cleanup">{t('cleanupsHeld')}</option>
              </Select>
            </div>
            <div className="w-28">
              <Label htmlFor="iv">{t('impactValue')}</Label>
              <Input id="iv" type="number" min={1} value={impactValue} onChange={(e) => setImpactValue(e.target.value)} />
            </div>
            <Button onClick={logImpact} disabled={!impactValue}>{t('save')}</Button>
          </div>
          <div className="border-t border-stone-100 pt-3">
            <p className="mb-2 text-xs font-bold text-stone-500">{t('yourStats')}: {num(totals.mine.wasteKg)} {t('wasteKg')} · {num(totals.mine.trees)} {t('treesPlanted')} · {num(totals.mine.items)} {t('itemsShared')}</p>
            <BarChart data={[
              { label: t('wasteKg'), value: totals.wasteKg, color: 'bg-emerald-600' },
              { label: t('treesPlanted'), value: totals.trees, color: 'bg-green-600' },
              { label: t('cleanupsHeld'), value: totals.cleanups, color: 'bg-brand-600' },
              { label: t('itemsShared'), value: totals.items, color: 'bg-amber-500' },
            ]} />
          </div>
        </Card>
      </section>
    </div>
  );
}
