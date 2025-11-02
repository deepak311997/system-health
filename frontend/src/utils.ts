import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string) {
  if (!date) return '—';
  const hasTimezone = /Z$|[+-]\d{2}:\d{2}$/.test(date);
  const iso = hasTimezone ? date : `${date}Z`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleString(undefined, { timeZoneName: 'short' });
}

export const healthStatusColors = {
  online: 'text-[#22c55e] bg-[#22c55e]/10 ring-[#22c55e]/30',
  offline: 'text-[#ef4444] bg-[#ef4444]/10 ring-[#ef4444]/30',
} as const;

export function formatDateFromMs(ms: number) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { timeZoneName: 'short' });
}
