// Every piece of UI text comes from the language files (approved spec, Technical requirements).
// en/* is the source of truth; ar/* must have exactly the same keys (enforced by the Shape type).
import { useMemo } from 'react';
import { useStore } from '@/store/store';
import type { Lang } from '@/types';
import { en } from './en';
import { ar } from './ar';

const dicts: Record<Lang, unknown> = { en, ar };
const TZ = 'Asia/Muscat';

function lookup(dict: unknown, key: string): string | undefined {
  let cur: unknown = dict;
  for (const part of key.split('.')) {
    if (cur && typeof cur === 'object' && part in (cur as Record<string, unknown>)) cur = (cur as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof cur === 'string' ? cur : undefined;
}

export type Vars = Record<string, string | number>;

export function makeT(lang: Lang) {
  const locale = lang === 'ar' ? 'ar-OM-u-nu-latn' : 'en-GB';
  const t = (key: string, vars?: Vars): string => {
    let s = lookup(dicts[lang], key) ?? lookup(dicts.en, key);
    if (s === undefined) {
      if (import.meta.env.DEV) console.warn('[i18n] missing key', key);
      return key;
    }
    if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
    return s;
  };
  /** Packed text "key|var0|var1"; a var starting with @ is itself a key. */
  const tp = (packed: string) => {
    const [key, ...vs] = packed.split('|');
    const vars: Vars = {};
    vs.forEach((v, i) => { vars[i] = v.startsWith('@') ? t(v.slice(1)) : v; });
    return t(key, vars);
  };
  const num = (n: number) => new Intl.NumberFormat(locale).format(n);
  const compact = (n: number) => new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  const date = (iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
    new Intl.DateTimeFormat(locale, { timeZone: TZ, ...opts }).format(new Date(iso));
  const time = (iso: string) => new Intl.DateTimeFormat(locale, { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
  const dayTime = (iso: string) => `${date(iso, { weekday: 'long' })} · ${time(iso)}`;
  const month = (ym?: string) => (ym ? (ym.length === 4 ? ym : date(`${ym}-01T12:00:00Z`, { month: 'short', year: 'numeric' })) : '');
  const ago = (iso: string) => {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return t('time.now');
    if (s < 3600) return t('time.m', { n: Math.floor(s / 60) });
    if (s < 86400) return t('time.h', { n: Math.floor(s / 3600) });
    if (s < 86400 * 7) return t('time.d', { n: Math.floor(s / 86400) });
    return date(iso, { day: 'numeric', month: 'short' });
  };
  const until = (iso: string) => {
    const s = Math.max(0, (new Date(iso).getTime() - Date.now()) / 1000);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };
  return { t, tp, lang, dir: (lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr', num, compact, date, time, dayTime, month, ago, until };
}

export type T = ReturnType<typeof makeT>;

export function useT(): T {
  const lang = useStore((s) => s.lang);
  return useMemo(() => makeT(lang), [lang]);
}
