'use client';

import type { ButtonHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, InputHTMLAttributes } from 'react';
import { Clock, CheckCircle2, Loader2, CheckCheck, Inbox, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import type { IssueStatus, Severity } from '@/lib/types';
import { categoryById } from '@/lib/constants';

type BtnVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'amber';
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant; size?: 'sm' | 'md' | 'lg';
}
const BTN: Record<BtnVariant, string> = {
  primary: 'bg-brand-700 text-white border-b-4 border-brand-950 hover:bg-brand-600 active:border-b-0 active:translate-y-1',
  secondary: 'bg-white text-brand-800 border-2 border-brand-700 hover:bg-brand-50',
  danger: 'bg-red-600 text-white border-b-4 border-red-900 hover:bg-red-500 active:border-b-0 active:translate-y-1',
  ghost: 'text-brand-800 hover:bg-brand-100/70',
  amber: 'bg-amber-500 text-brand-950 border-b-4 border-amber-800 hover:bg-amber-400 active:border-b-0 active:translate-y-1',
};
export function Button({ variant = 'primary', size = 'md', className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-[background-color,transform] min-h-[44px] px-4 text-[15px] disabled:opacity-50 disabled:pointer-events-none',
        BTN[variant],
        size === 'sm' && 'min-h-[36px] px-3 text-sm',
        size === 'lg' && 'min-h-[52px] px-6 text-base',
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-2xl border border-brand-900/15 bg-white shadow-soft', className)}>{children}</div>;
}

export function Badge({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold', className)}>
      {children}
    </span>
  );
}

const FIELD = 'w-full rounded-xl border-2 border-brand-900/20 bg-white px-3.5 py-2.5 text-[15px] text-stone-900 placeholder:text-stone-400 focus:border-brand-700 focus:outline-none focus:ring-4 focus:ring-amber-300/60 min-h-[44px]';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(FIELD, props.className)} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(FIELD, 'min-h-[88px]', props.className)} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(FIELD, props.className)} />;
}
export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-bold text-brand-900">{children}</label>;
}

export function Avatar({ name, color = 'bg-brand-600', size = 'md' }: { name: string; color?: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('');
  const sz = size === 'sm' ? 'h-8 w-8 text-xs' : size === 'lg' ? 'h-14 w-14 text-lg' : 'h-10 w-10 text-sm';
  return (
    <span aria-hidden className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white', color, sz)}>
      {initials}
    </span>
  );
}

const STATUS_STYLE: Record<IssueStatus, { cls: string; icon: LucideIcon }> = {
  reported: { cls: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300', icon: Clock },
  acknowledged: { cls: 'bg-stone-100 text-stone-800 ring-1 ring-stone-300', icon: CheckCircle2 },
  in_progress: { cls: 'bg-brand-100 text-brand-900 ring-1 ring-brand-300', icon: Loader2 },
  resolved: { cls: 'bg-brand-700 text-white', icon: CheckCheck },
};
export function StatusBadge({ status, label }: { status: IssueStatus; label: string }) {
  const s = STATUS_STYLE[status];
  const Icon = s.icon;
  return <Badge className={s.cls}><Icon size={13} aria-hidden />{label}</Badge>;
}

const SEV_STYLE: Record<Severity, string> = {
  low: 'bg-emerald-100 text-emerald-900',
  medium: 'bg-amber-100 text-amber-900',
  high: 'bg-red-100 text-red-900',
};
export function SeverityBadge({ severity, label }: { severity: Severity; label: string }) {
  return <Badge className={SEV_STYLE[severity]}>{label}</Badge>;
}

export function CategoryBadge({ category, lang }: { category: Parameters<typeof categoryById>[0]; lang: 'bn' | 'en' }) {
  const c = categoryById(category);
  const Icon = c.icon;
  return (
    <Badge className="bg-brand-50 text-brand-900 ring-1 ring-brand-200">
      <Icon size={13} aria-hidden />{lang === 'bn' ? c.bn : c.en}
    </Badge>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 font-display text-xl font-bold text-brand-900">
        <span className="h-2.5 w-2.5 shrink-0 rotate-45 bg-amber-500" aria-hidden />
        {children}
      </h2>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, message, action }: { icon?: LucideIcon; message: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-brand-900/20 bg-white/70 px-6 py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-800">
        <Icon size={24} aria-hidden />
      </span>
      <p className="text-sm text-stone-600">{message}</p>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-xl bg-stone-200', className)} />;
}

export function BarChart({ data, max }: { data: { label: string; value: number; color?: string }[]; max?: number }) {
  const { num } = useStore();
  const m = max ?? Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-2.5">
      {data.map((d) => (
        <div key={d.label} className="flex items-center gap-3">
          <span className="w-32 shrink-0 truncate text-sm text-stone-700">{d.label}</span>
          <div className="h-5 flex-1 overflow-hidden rounded-md bg-stone-100" role="img" aria-label={`${d.label}: ${d.value}`}>
            <div className={cn('h-full rounded-md', d.color ?? 'bg-brand-600')} style={{ width: `${Math.max(3, (d.value / m) * 100)}%` }} />
          </div>
          <span className="w-8 text-right text-sm font-semibold text-stone-800">{num(d.value)}</span>
        </div>
      ))}
    </div>
  );
}
