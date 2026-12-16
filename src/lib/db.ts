// מסד הנתונים המקומי (IndexedDB) – נשמר במכשיר גם אחרי סגירה, רענון ועדכון גרסה.
// כשמחוברים לחשבון, הנתונים מסונכרנים גם לענן (ראו cloud.ts).
import Dexie, { type Table } from 'dexie';

export interface PageRecord {
  /** מזהה: masechetId:daf */
  key: string;
  masechet: string;
  daf: number;
  /** מתי סומן כנלמד (ISO), או null אם לא נלמד */
  learnedAt: string | null;
  note: string;
  /** חותמת זמן של השינוי האחרון – לצורך מיזוג בין מכשירים */
  updatedAt: number;
}

export interface SettingRecord {
  key: string;
  value: unknown;
  updatedAt: number;
}

class ShasDB extends Dexie {
  pages!: Table<PageRecord, string>;
  settings!: Table<SettingRecord, string>;
  constructor() {
    super('hashas-sheli');
    this.version(1).stores({
      pages: 'key, masechet, learnedAt, updatedAt',
      settings: 'key',
    });
  }
}

export const db = new ShasDB();

/** בקשה מהדפדפן לשמירה קבועה, כדי שלא ימחק נתונים כשחסר מקום */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist();
  } catch {
    /* לא נתמך – לא נורא */
  }
}
