// חישובי התקדמות וסטטיסטיקות – פונקציות טהורות, נבדקות בבדיקות אוטומטיות.
import { MASECHTOT, TOTAL_DAFIM, dafimOf, pageKey, type Masechet } from '../data/shas';
import type { PageRecord } from './db';
import { dayKey, dayKeyToDate } from './hebrew';

export type PagesMap = Record<string, PageRecord>;
export type MasechetStatus = 'done' | 'started' | 'not-started';

export interface MasechetProgress {
  masechet: Masechet;
  total: number;
  learned: number;
  remaining: number;
  percent: number;
  status: MasechetStatus;
  /** תאריך השלמת המסכת – הדף האחרון שנלמד, רק אם כל הדפים נלמדו */
  completedAt: string | null;
}

export function isLearned(pages: PagesMap, masechetId: string, daf: number): boolean {
  return !!pages[pageKey(masechetId, daf)]?.learnedAt;
}

export function masechetProgress(pages: PagesMap, ms: Masechet): MasechetProgress {
  const dafim = dafimOf(ms);
  let learned = 0;
  let last: string | null = null;
  for (const d of dafim) {
    const at = pages[pageKey(ms.id, d)]?.learnedAt;
    if (at) {
      learned++;
      if (!last || at > last) last = at;
    }
  }
  const total = dafim.length;
  const status: MasechetStatus = learned === total ? 'done' : learned > 0 ? 'started' : 'not-started';
  return {
    masechet: ms,
    total,
    learned,
    remaining: total - learned,
    percent: Math.floor((learned / total) * 1000) / 10,
    status,
    completedAt: status === 'done' ? last : null,
  };
}

export function allProgress(pages: PagesMap): MasechetProgress[] {
  return MASECHTOT.map((ms) => masechetProgress(pages, ms));
}

export interface Overview {
  learned: number;
  remaining: number;
  total: number;
  percent: number;
  done: number;
  started: number;
  notStarted: number;
}

export function overview(pages: PagesMap): Overview {
  const list = allProgress(pages);
  const learned = list.reduce((s, p) => s + p.learned, 0);
  return {
    learned,
    total: TOTAL_DAFIM,
    remaining: TOTAL_DAFIM - learned,
    percent: Math.floor((learned / TOTAL_DAFIM) * 1000) / 10,
    done: list.filter((p) => p.status === 'done').length,
    started: list.filter((p) => p.status === 'started').length,
    notStarted: list.filter((p) => p.status === 'not-started').length,
  };
}

/** רשימת כל הדפים שנלמדו, מהחדש לישן */
export function learnedList(pages: PagesMap): PageRecord[] {
  return Object.values(pages)
    .filter((p) => p.learnedAt)
    .sort((a, b) => (b.learnedAt! > a.learnedAt! ? 1 : -1));
}

/** כמה דפים נלמדו בכל יום (מפתח YYYY-MM-DD) */
export function perDay(pages: PagesMap): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of Object.values(pages)) {
    if (!p.learnedAt) continue;
    const k = dayKey(new Date(p.learnedAt));
    out[k] = (out[k] ?? 0) + 1;
  }
  return out;
}

/** כמה דפים נלמדו בכל חודש (מפתח YYYY-MM) */
export function perMonth(pages: PagesMap): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(perDay(pages))) {
    const m = k.slice(0, 7);
    out[m] = (out[m] ?? 0) + n;
  }
  return out;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/**
 * רצף ימי לימוד: מספר הימים הרצופים עם לפחות דף אחד, עד היום.
 * אם היום עוד לא נלמד – הרצף נספר עד אתמול (הוא עדיין לא נשבר).
 */
export function currentStreak(pages: PagesMap, today = new Date()): number {
  const days = perDay(pages);
  let cursor = today;
  if (!days[dayKey(cursor)]) cursor = addDays(cursor, -1);
  let n = 0;
  while (days[dayKey(cursor)]) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

/** הרצף הארוך ביותר אי פעם */
export function longestStreak(pages: PagesMap): number {
  const keys = Object.keys(perDay(pages)).sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of keys) {
    const d = dayKeyToDate(k);
    run = prev && dayKey(addDays(prev, 1)) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export function learnedToday(pages: PagesMap, today = new Date()): number {
  return perDay(pages)[dayKey(today)] ?? 0;
}
