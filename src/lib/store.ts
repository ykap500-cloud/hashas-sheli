// מצב האפליקציה: טעינה מהמסד המקומי, שינויים, מיזוג עם הענן ועדכון המסכים.
import { useSyncExternalStore } from 'react';
import { MASECHET_BY_ID, dafimOf, pageKey } from '../data/shas';
import { db, type PageRecord, type SettingRecord } from './db';
import { masechetProgress, type PagesMap } from './stats';

export interface Settings {
  dailyGoal: number;
}

export type SyncStatus = 'local' | 'connecting' | 'synced' | 'offline' | 'error';

export interface CloudUser {
  uid: string;
  name: string | null;
  email: string | null;
  photo: string | null;
}

export interface AppState {
  loaded: boolean;
  pages: PagesMap;
  settings: Settings;
  user: CloudUser | null;
  sync: SyncStatus;
  cloudAvailable: boolean;
  /** מסכת שזה עתה הושלמה – להצגת הודעת "מזל טוב" */
  celebrate: string | null;
  /** בתהליך התחברות לענן */
  signingIn: boolean;
  /** הודעת שגיאה בהתחברות */
  authError: string | null;
}

const DEFAULT_SETTINGS: Settings = { dailyGoal: 1 };

let state: AppState = {
  loaded: false,
  pages: {},
  settings: { ...DEFAULT_SETTINGS },
  user: null,
  sync: 'local',
  cloudAvailable: false,
  celebrate: null,
  signingIn: typeof sessionStorage !== 'undefined' && sessionStorage.getItem('signing-in') === '1',
  authError: null,
};

const listeners = new Set<() => void>();
function emit() {
  for (const l of listeners) l();
}
export function setState(patch: Partial<AppState>) {
  state = { ...state, ...patch };
  emit();
}
export function getState() {
  return state;
}
export function useAppState(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

// ---- חיבור לענן (מוגדר ע"י cloud.ts כדי למנוע תלות מעגלית) ----
type Pusher = { page(rec: PageRecord): void; setting(rec: SettingRecord): void };
let pusher: Pusher | null = null;
export function setCloudPusher(p: Pusher | null) {
  pusher = p;
}

function settingsFrom(records: SettingRecord[]): Settings {
  const s: Settings = { ...DEFAULT_SETTINGS };
  for (const r of records) {
    if (r.key === 'dailyGoal' && typeof r.value === 'number' && r.value > 0) s.dailyGoal = r.value;
  }
  return s;
}

export async function loadLocal() {
  const [pages, settings] = await Promise.all([db.pages.toArray(), db.settings.toArray()]);
  const map: PagesMap = {};
  for (const p of pages) map[p.key] = p;
  setState({ loaded: true, pages: map, settings: settingsFrom(settings) });
}

async function savePage(rec: PageRecord, push = true) {
  await db.pages.put(rec);
  setState({ pages: { ...state.pages, [rec.key]: rec } });
  if (push) pusher?.page(rec);
}

function baseRecord(masechetId: string, daf: number): PageRecord {
  const key = pageKey(masechetId, daf);
  return state.pages[key] ?? { key, masechet: masechetId, daf, learnedAt: null, note: '', updatedAt: 0 };
}

/** סימון דף כנלמד – לחיצה אחת */
export async function markLearned(masechetId: string, daf: number, when = new Date()) {
  const ms = MASECHET_BY_ID[masechetId];
  const before = masechetProgress(state.pages, ms).status;
  await savePage({ ...baseRecord(masechetId, daf), learnedAt: when.toISOString(), updatedAt: Date.now() });
  const after = masechetProgress(state.pages, ms).status;
  if (before !== 'done' && after === 'done') setState({ celebrate: masechetId });
}

/** ביטול סימון – נקרא רק אחרי אישור מפורש של המשתמש */
export async function unmarkLearned(masechetId: string, daf: number) {
  await savePage({ ...baseRecord(masechetId, daf), learnedAt: null, updatedAt: Date.now() });
}

/** סימון כל הדפים שטרם נלמדו במסכת, בתאריך שנבחר. דפים שכבר נלמדו שומרים על התאריך שלהם. */
export async function markAllLearned(masechetId: string, when = new Date()): Promise<number> {
  const ms = MASECHET_BY_ID[masechetId];
  const before = masechetProgress(state.pages, ms).status;
  const now = Date.now();
  const recs = dafimOf(ms)
    .filter((d) => !state.pages[pageKey(masechetId, d)]?.learnedAt)
    .map((d) => ({ ...baseRecord(masechetId, d), learnedAt: when.toISOString(), updatedAt: now }));
  await saveMany(recs);
  if (before !== 'done' && recs.length) setState({ celebrate: masechetId });
  return recs.length;
}

/** ביטול סימון כל הדפים במסכת – נקרא רק אחרי אישור מפורש */
export async function unmarkAll(masechetId: string): Promise<number> {
  const now = Date.now();
  const recs = dafimOf(MASECHET_BY_ID[masechetId])
    .filter((d) => state.pages[pageKey(masechetId, d)]?.learnedAt)
    .map((d) => ({ ...baseRecord(masechetId, d), learnedAt: null, updatedAt: now }));
  await saveMany(recs);
  return recs.length;
}

async function saveMany(recs: PageRecord[]) {
  if (!recs.length) return;
  await db.pages.bulkPut(recs);
  const next = { ...state.pages };
  for (const r of recs) next[r.key] = r;
  setState({ pages: next });
  for (const r of recs) pusher?.page(r);
}

export async function setNote(masechetId: string, daf: number, note: string) {
  await savePage({ ...baseRecord(masechetId, daf), note: note.trim(), updatedAt: Date.now() });
}

export async function setDailyGoal(n: number) {
  const rec: SettingRecord = { key: 'dailyGoal', value: n, updatedAt: Date.now() };
  await db.settings.put(rec);
  setState({ settings: { ...state.settings, dailyGoal: n } });
  pusher?.setting(rec);
}

export function dismissCelebration() {
  setState({ celebrate: null });
}

/** מיזוג רשומה מבחוץ (ענן או גיבוי): החדשה יותר גוברת */
export async function mergePages(incoming: PageRecord[]): Promise<{ changed: PageRecord[]; localNewer: PageRecord[] }> {
  const changed: PageRecord[] = [];
  const incomingKeys = new Set<string>();
  for (const rec of incoming) {
    if (!MASECHET_BY_ID[rec.masechet]) continue;
    incomingKeys.add(rec.key);
    const local = state.pages[rec.key];
    if (!local || rec.updatedAt > local.updatedAt) changed.push(rec);
  }
  if (changed.length) {
    await db.pages.bulkPut(changed);
    const next = { ...state.pages };
    for (const r of changed) next[r.key] = r;
    setState({ pages: next });
  }
  const incomingByKey = new Map(incoming.map((r) => [r.key, r]));
  const localNewer = Object.values(state.pages).filter((l) => {
    const r = incomingByKey.get(l.key);
    return !r || l.updatedAt > r.updatedAt;
  });
  return { changed, localNewer };
}

export async function mergeSettings(incoming: SettingRecord[]): Promise<SettingRecord[]> {
  const local = await db.settings.toArray();
  const localBy = new Map(local.map((r) => [r.key, r]));
  const newer = incoming.filter((r) => !localBy.has(r.key) || r.updatedAt > localBy.get(r.key)!.updatedAt);
  if (newer.length) await db.settings.bulkPut(newer);
  const all = await db.settings.toArray();
  setState({ settings: settingsFrom(all) });
  const inBy = new Map(incoming.map((r) => [r.key, r]));
  return all.filter((l) => !inBy.has(l.key) || l.updatedAt > inBy.get(l.key)!.updatedAt);
}
