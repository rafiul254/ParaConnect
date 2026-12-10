'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, User, ShieldCheck, HeartHandshake, LogIn } from 'lucide-react';
import { useStore } from '@/lib/store';
import { DEMO_ACCOUNTS } from '@/lib/constants';
import { signupSchema } from '@/lib/validators';
import { cn } from '@/lib/utils';
import { LangSwitch } from '@/components/LangSwitch';
import { Button, Card, Input, Label } from '@/components/ui';

const ACCOUNT_META = [
  { key: 'resident', icon: User, labelKey: 'accountResident', descBn: 'সমস্যা রিপোর্ট, সাহায্য, চেক-ইন', descEn: 'Report issues, help, check-ins' },
  { key: 'moderator', icon: ShieldCheck, labelKey: 'accountModerator', descBn: 'স্ট্যাটাস পরিচালনা, নোটিশ, সিমুলেট জরুরি অবস্থা', descEn: 'Manage statuses, notices, simulate emergency' },
  { key: 'buddy', icon: HeartHandshake, labelKey: 'accountBuddy', descBn: 'প্রতিবেশী চেক-ইন চেকলিস্ট', descEn: 'Neighbour check-in checklist' },
] as const;

export default function LoginPage() {
  const { user, t, login, signIn, register, state } = useStore();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [error, setError] = useState<'' | 'loginFailed' | 'emailTaken' | 'invalidSignup'>('');

  useEffect(() => {
    if (user) router.replace('/home');
  }, [user, router]);

  const quickLogin = (userId: string) => {
    login(userId);
    router.push('/home');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      if (await signIn(email, password)) router.push('/home');
      else setError('loginFailed');
      return;
    }
    if (!signupSchema.safeParse({ name, email, password }).success) return setError('invalidSignup');
    if ((await register(name, email, password)) === 'exists') return setError('emailTaken');
    router.push('/home');
  };

  const switchMode = (next: 'login' | 'signup') => {
    setMode(next);
    setError('');
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-6">
      <div className="flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-800 hover:underline">
          <ArrowLeft size={16} aria-hidden />{t('back')}
        </Link>
        <LangSwitch />
      </div>

      <div className="mt-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-mark-512.png" alt="" width={64} height={64} className="mx-auto h-16 w-16 rounded-2xl ring-2 ring-brand-900/20" />
        <h1 className="mt-4 text-3xl font-bold text-brand-900">{t('loginTitle')}</h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">{t('loginSub')}</p>
      </div>

      <Card className="mt-6 p-5">
        <h2 className="text-sm font-bold text-stone-900">{t('demoAccounts')}</h2>
        <div className="mt-3 space-y-2">
          {ACCOUNT_META.map((m) => {
            const acc = DEMO_ACCOUNTS.find((a) => a.key === m.key)!;
            const Icon = m.icon;
            return (
              <button
                key={m.key}
                onClick={() => quickLogin(acc.userId)}
                className="flex w-full items-center gap-3 rounded-xl border-2 border-brand-900/20 px-3.5 py-3 text-left transition hover:border-brand-700 hover:bg-amber-50"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-700 text-white">
                  <Icon size={20} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-stone-900">{t(m.labelKey as never)}</span>
                  <span className="block truncate text-xs text-stone-500">{state.lang === 'bn' ? m.descBn : m.descEn}</span>
                  <span className="block truncate text-xs text-stone-400">{acc.email}</span>
                </span>
                <LogIn size={16} className="shrink-0 text-brand-700" aria-hidden />
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-center text-xs text-stone-500">{t('demoHint')}</p>
      </Card>

      <div className="my-5 flex items-center gap-3 text-xs font-semibold text-stone-400" aria-hidden>
        <span className="h-px flex-1 bg-brand-900/20" />{t('orLabel')}<span className="h-px flex-1 bg-brand-900/20" />
      </div>

      <Card className="p-5">
        <div role="tablist" className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-brand-50 p-1">
          {(['login', 'signup'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              type="button"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={cn('min-h-[40px] rounded-lg text-sm font-bold', mode === m ? 'bg-white text-brand-900 shadow-soft' : 'text-stone-600')}
            >
              {t(m === 'login' ? 'loginBtn' : 'createAccount')}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <Label htmlFor="name">{t('fullName')}</Label>
              <Input id="name" autoComplete="name" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} required />
            </div>
          )}
          <div>
            <Label htmlFor="email">{t('email')}</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} required />
          </div>
          <div>
            <Label htmlFor="password">{t('password')}</Label>
            <Input
              id="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              required
            />
            {mode === 'signup' && <p className="mt-1 text-xs text-stone-500">{t('passwordMin')}</p>}
          </div>
          {error && <p role="alert" className="text-sm font-semibold text-red-700">{t(error)}</p>}
          <Button type="submit" className="w-full">{t(mode === 'login' ? 'loginBtn' : 'createAccount')}</Button>
        </form>
        <p className="mt-3 text-center text-xs text-stone-500">{t('accountsLocalNote')}</p>
      </Card>

      <p className="mt-6 text-center text-xs leading-relaxed text-stone-500">{t('privacyNote')}</p>
    </div>
  );
}
