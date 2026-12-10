'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Camera, Sparkles, MapPin, ClipboardCheck, Upload, Loader2,
  LocateFixed, Check, AlertTriangle, ArrowLeft, ArrowRight,
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { CATEGORIES, PARA, SAMPLE_PHOTOS, categoryById } from '@/lib/constants';
import { Button, Card, Input, Label, Select, Textarea, SectionTitle } from '@/components/ui';
import { aiClassify, buildComplaint } from '@/lib/ai';
import { reportIssueSchema } from '@/lib/validators';
import { uid, distanceM, formatDate, cn } from '@/lib/utils';
import type { IssueCategory, Severity } from '@/lib/types';

const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });

const STEPS = [
  { key: 'stepPhoto', icon: Camera },
  { key: 'stepAi', icon: Sparkles },
  { key: 'stepLocation', icon: MapPin },
  { key: 'stepReview', icon: ClipboardCheck },
] as const;

export default function ReportPage() {
  const { state, user, t, num, addIssue } = useStore();
  const router = useRouter();
  const lang = state.lang;

  const [step, setStep] = useState(0);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [description, setDescription] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMethod, setAiMethod] = useState<'vision' | 'live' | 'demo'>('demo');
  const [category, setCategory] = useState<IssueCategory>('other');
  const [severity, setSeverity] = useState<Severity>('medium');
  const [title, setTitle] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [complaintBn, setComplaintBn] = useState('');
  const [complaintEn, setComplaintEn] = useState('');
  const [lat, setLat] = useState(PARA.centerLat);
  const [lng, setLng] = useState(PARA.centerLng);
  const [address, setAddress] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const aiRan = useRef(false);

  const runAi = async () => {
    setAiLoading(true);
    const res = await aiClassify(description, fileName, photoUrl);
    setAiMethod(res.method);
    setCategory(res.category);
    setSeverity(res.severity);
    setTitle(res.titleBn);
    setTitleEn(res.titleEn);
    const c = buildComplaint({
      category: res.category,
      titleBn: res.titleBn, titleEn: res.titleEn,
      // The resident writes in the language they are using; the other-language letter
      // uses the AI title so each letter stays in ONE language.
      descBn: lang === 'bn' && description ? description : res.titleBn,
      descEn: lang === 'en' && description ? description : res.titleEn,
      address: lang === 'bn' && address ? address : PARA.nameBn,
      addressEn: lang === 'en' && address ? address : PARA.nameEn,
      date: formatDate(new Date().toISOString(), 'bn'),
      dateEn: formatDate(new Date().toISOString(), 'en'),
      reporterName: user?.name, reporterNameEn: user?.nameEn,
    });
    setComplaintBn(c.bn);
    setComplaintEn(c.en);
    setAiLoading(false);
  };

  useEffect(() => {
    if (step === 1 && !aiRan.current) {
      aiRan.current = true;
      runAi();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('uploadHint'); return; }
    setError(null);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setPhotoUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLat(pos.coords.latitude); setLng(pos.coords.longitude); },
      () => { /* keep para centre */ },
      { timeout: 8000 },
    );
  };

  const duplicate = useMemo(() => {
    if (step < 2) return null;
    return state.issues.find(
      (i) => i.category === category && i.status !== 'resolved' && distanceM(lat, lng, i.lat, i.lng) < 500,
    ) ?? null;
  }, [state.issues, category, lat, lng, step]);

  const shownTitle = lang === 'bn' ? title : titleEn;
  const canNext = step === 0 ? Boolean(photoUrl) : step === 1 ? shownTitle.trim().length >= 3 && description.trim().length >= 5 : true;

  const post = () => {
    if (!user) return;
    const parsed = reportIssueSchema.safeParse({
      title: title || titleEn, titleEn: titleEn || title, description,
      category, severity, lat, lng, address: address || PARA.nameBn,
      photoUrl: photoUrl ?? undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.path[0] === 'title' ? 'titleRequired' : 'descRequired');
      return;
    }
    setPosting(true);
    const cat = categoryById(category);
    const id = uid();
    addIssue({
      id, paraId: PARA.id, reporterId: user.id,
      title: title || titleEn, titleEn: titleEn || title,
      // free text is stored in the language it was written in; readers of the other
      // language see it as written (never machine-guessed)
      description: lang === 'bn' ? description : '', descriptionEn: lang === 'en' ? description : '',
      category, severity, status: 'reported',
      lat, lng,
      address: lang === 'bn' ? (address || PARA.nameBn) : '',
      addressEn: lang === 'en' ? (address || PARA.nameEn) : '',
      photoUrl: photoUrl ?? undefined,
      complaintBn, complaintEn, authorityBn: cat.authorityBn, authorityEn: cat.authorityEn,
      createdAt: new Date().toISOString(),
    });
    router.push(`/issues/${id}`);
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-stone-900">{t('reportTitle')}</h1>

      <ol className="flex items-center gap-1" aria-label={t('reportTitle')}>
        {STEPS.map((s, i) => (
          <li key={s.key} className="flex flex-1 items-center gap-1 last:flex-none">
            <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold', i < step ? 'bg-emerald-600 text-white' : i === step ? 'bg-brand-700 text-white' : 'bg-stone-200 text-stone-500')}>
              {i < step ? <Check size={14} aria-hidden /> : <s.icon size={14} aria-hidden />}
            </span>
            <span className={cn('hidden text-xs font-semibold sm:block', i === step ? 'text-brand-800' : 'text-stone-500')}>{t(s.key as never)}</span>
            {i < STEPS.length - 1 && <span className="mx-1 h-0.5 flex-1 rounded bg-stone-200" aria-hidden />}
          </li>
        ))}
      </ol>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-800">{t(error as never)}</p>}

      {step === 0 && (
        <Card className="space-y-4 p-5">
          <SectionTitle>{t('stepPhoto')}</SectionTitle>
          {photoUrl ? (
            <div className="space-y-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl} alt={t('photo')} className="h-56 w-full rounded-2xl object-cover" />
              <Button variant="secondary" onClick={() => { setPhotoUrl(null); setFileName(''); }}>{t('uploadPhoto')}</Button>
            </div>
          ) : (
            <>
              <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50 px-4 py-10 text-center hover:bg-brand-100/60">
                <Upload size={28} className="text-brand-700" aria-hidden />
                <span className="font-bold text-brand-900">{t('uploadPhoto')}</span>
                <span className="text-xs text-stone-500">{t('uploadHint')}</span>
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
              <div>
                <p className="mb-2 text-sm font-semibold text-stone-700">{t('samplePhoto')}</p>
                <div className="grid grid-cols-2 gap-2">
                  {SAMPLE_PHOTOS.map((p) => (
                    <button key={p.url} onClick={() => { setPhotoUrl(p.url); setFileName(p.url); setError(null); }} className="overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={lang === 'bn' ? p.bn : p.en} className="h-24 w-full object-cover" loading="lazy" />
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          {!photoUrl && <p className="text-xs text-stone-500">{t('pickPhotoFirst')}</p>}
        </Card>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <Card className="space-y-3 p-5">
            <SectionTitle>{t('description')}</SectionTitle>
            <div>
              <Label htmlFor="desc">{t('description')}</Label>
              <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t('descPlaceholder')} />
            </div>
            <Button onClick={runAi} disabled={aiLoading} variant="secondary">
              {aiLoading ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />}
              {aiLoading ? t('aiSuggesting') : t('aiComplaint')}
            </Button>
            <p className="text-xs text-stone-500" aria-live="polite">{aiMethod === 'demo' ? t('aiDemoNote') : t('aiLiveNote')}</p>
          </Card>

          <Card className="space-y-3 p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="cat">{t('aiCategory')}</Label>
                <Select id="cat" value={category} onChange={(e) => setCategory(e.target.value as IssueCategory)}>
                  {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{lang === 'bn' ? c.bn : c.en}</option>)}
                </Select>
              </div>
              <div>
                <Label htmlFor="sev">{t('aiSeverity')}</Label>
                <Select id="sev" value={severity} onChange={(e) => setSeverity(e.target.value as Severity)}>
                  <option value="low">{t('sevLow')}</option>
                  <option value="medium">{t('sevMedium')}</option>
                  <option value="high">{t('sevHigh')}</option>
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="title">{t('aiTitle')}</Label>
              <Input
                id="title"
                value={shownTitle}
                onChange={(e) => (lang === 'bn' ? setTitle(e.target.value) : setTitleEn(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="cbn">{t('complaintBn')}</Label>
              <Textarea id="cbn" value={complaintBn} onChange={(e) => setComplaintBn(e.target.value)} className="min-h-[160px]" />
            </div>
            <div>
              <Label htmlFor="cen">{t('complaintEn')}</Label>
              <Textarea id="cen" value={complaintEn} onChange={(e) => setComplaintEn(e.target.value)} className="min-h-[160px]" />
            </div>
          </Card>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          {duplicate && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4" role="alert">
              <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-700" aria-hidden />
              <div className="text-sm">
                <p className="font-semibold text-amber-900">{t('duplicateHint')}</p>
                <Link href={`/issues/${duplicate.id}`} className="font-bold text-brand-800 underline">
                  {lang === 'bn' ? duplicate.title : duplicate.titleEn}
                </Link>
              </div>
            </div>
          )}
          <Card className="space-y-3 p-5">
            <SectionTitle>{t('tapMap')}</SectionTitle>
            <MapView
              markers={[{ lat, lng, title: t('selectedLocation'), color: '#F28C28' }]}
              center={[lat, lng]}
              height={300}
              onMapClick={(la, ln) => { setLat(la); setLng(ln); }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={useMyLocation}>
                <LocateFixed size={15} aria-hidden />{t('useMyLocation')}
              </Button>
              <span className="text-xs text-stone-500" dir="ltr">{num(lat.toFixed(5))}, {num(lng.toFixed(5))}</span>
            </div>
            <div>
              <Label htmlFor="addr">{t('location')}</Label>
              <Input id="addr" value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t('addressPlaceholder')} />
            </div>
          </Card>
        </div>
      )}

      {step === 3 && (
        <Card className="space-y-3 p-5">
          <SectionTitle>{t('reviewHint')}</SectionTitle>
          {photoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt={t('photo')} className="h-44 w-full rounded-2xl object-cover" />
          )}
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="font-semibold text-stone-500">{t('aiTitle')}</dt><dd className="text-right font-bold text-stone-900">{shownTitle}</dd></div>
            <div className="flex justify-between gap-3"><dt className="font-semibold text-stone-500">{t('aiCategory')}</dt><dd className="font-bold text-stone-900">{lang === 'bn' ? categoryById(category).bn : categoryById(category).en}</dd></div>
            <div className="flex justify-between gap-3"><dt className="font-semibold text-stone-500">{t('severity')}</dt><dd className="font-bold text-stone-900">{t(({ low: 'sevLow', medium: 'sevMedium', high: 'sevHigh' } as const)[severity])}</dd></div>
            <div className="flex justify-between gap-3"><dt className="font-semibold text-stone-500">{t('location')}</dt><dd className="text-right font-bold text-stone-900">{address || (lang === 'bn' ? PARA.nameBn : PARA.nameEn)}</dd></div>
          </dl>
          <p className="whitespace-pre-line rounded-xl bg-cream p-3 text-sm text-stone-700">{description}</p>
        </Card>
      )}

      <div className="flex items-center justify-between gap-3">
        {step > 0 ? (
          <Button variant="secondary" onClick={() => { setStep((s) => s - 1); setError(null); }}>
            <ArrowLeft size={16} aria-hidden />{t('previous')}
          </Button>
        ) : <span />}
        {step < 3 ? (
          <Button onClick={() => { setStep((s) => s + 1); setError(null); }} disabled={!canNext}>
            {t('next')}<ArrowRight size={16} aria-hidden />
          </Button>
        ) : (
          <Button onClick={post} disabled={posting}>
            {posting ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Check size={16} aria-hidden />}
            {posting ? t('posting') : t('postIssue')}
          </Button>
        )}
      </div>
    </div>
  );
}
