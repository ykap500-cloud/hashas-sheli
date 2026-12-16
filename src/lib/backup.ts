// גיבוי לקובץ וייבוא גיבוי.
import { MASECHET_BY_ID } from '../data/shas';
import { db, type PageRecord, type SettingRecord } from './db';
import { dayKey } from './hebrew';
import { mergePages, mergeSettings } from './store';
import { pushAll } from './cloud';

export interface BackupFile {
  app: 'hashas-sheli';
  version: 1;
  exportedAt: string;
  pages: PageRecord[];
  settings: SettingRecord[];
}

export async function buildBackup(): Promise<BackupFile> {
  return {
    app: 'hashas-sheli',
    version: 1,
    exportedAt: new Date().toISOString(),
    pages: await db.pages.toArray(),
    settings: await db.settings.toArray(),
  };
}

export async function downloadBackup() {
  const data = await buildBackup();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hashas-sheli-backup-${dayKey(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseBackup(text: string): BackupFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('הקובץ אינו קובץ גיבוי תקין.');
  }
  const d = data as Partial<BackupFile>;
  if (d?.app !== 'hashas-sheli' || !Array.isArray(d.pages)) throw new Error('הקובץ אינו גיבוי של "הש"ס שלי".');
  const pages = d.pages.filter(
    (p): p is PageRecord =>
      !!p && typeof p.key === 'string' && !!MASECHET_BY_ID[p.masechet] && typeof p.daf === 'number' &&
      typeof p.updatedAt === 'number' && (p.learnedAt === null || typeof p.learnedAt === 'string'),
  ).map((p) => ({ ...p, note: typeof p.note === 'string' ? p.note : '' }));
  const settings = Array.isArray(d.settings) ? d.settings.filter((s) => s && typeof s.key === 'string') : [];
  return { app: 'hashas-sheli', version: 1, exportedAt: d.exportedAt ?? '', pages, settings };
}

/** ייבוא: ממזג את הגיבוי עם הקיים. רשומה חדשה יותר גוברת, ושום דבר לא נמחק. */
export async function importBackup(text: string): Promise<number> {
  const data = parseBackup(text);
  const { changed } = await mergePages(data.pages);
  await mergeSettings(data.settings);
  await pushAll(changed);
  return changed.length;
}
