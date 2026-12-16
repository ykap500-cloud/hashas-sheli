import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MASECHTOT, MASECHET_BY_ID, SEDARIM, TOTAL_DAFIM, dafimOf } from '../src/data/shas';
import { dafLabel, gematria } from '../src/lib/hebrew';
import { db } from '../src/lib/db';
import { getState, loadLocal, markAllLearned, markLearned, mergePages, setState, unmarkAll, unmarkLearned, setNote } from '../src/lib/store';
import { currentStreak, longestStreak, masechetProgress, overview, perDay, perMonth } from '../src/lib/stats';
import { buildBackup, importBackup, parseBackup } from '../src/lib/backup';

// מספר הדף האחרון בכל מסכת לפי דפוס וילנא (מקור בלתי תלוי לבדיקה)
const VILNA_LAST: Record<string, number> = {
  'ברכות': 64, 'שבת': 157, 'עירובין': 105, 'פסחים': 121, 'שקלים': 22, 'יומא': 88, 'סוכה': 56, 'ביצה': 40,
  'ראש השנה': 35, 'תענית': 31, 'מגילה': 32, 'מועד קטן': 29, 'חגיגה': 27, 'יבמות': 122, 'כתובות': 112,
  'נדרים': 91, 'נזיר': 66, 'סוטה': 49, 'גיטין': 90, 'קידושין': 82, 'בבא קמא': 119, 'בבא מציעא': 119,
  'בבא בתרא': 176, 'סנהדרין': 113, 'מכות': 24, 'שבועות': 49, 'עבודה זרה': 76, 'הוריות': 14, 'זבחים': 120,
  'מנחות': 110, 'חולין': 142, 'בכורות': 61, 'ערכין': 34, 'תמורה': 34, 'כריתות': 28, 'מעילה': 22,
  'תמיד': 33, 'מידות': 37, 'קינים': 25, 'נידה': 73,
};

async function reset() {
  await db.pages.clear();
  await db.settings.clear();
  setState({ pages: {}, celebrate: null });
  await loadLocal();
}

describe('נתוני הש"ס', () => {
  it('כל 40 המסכתות קיימות, בששת הסדרים', () => {
    expect(MASECHTOT).toHaveLength(40);
    expect(SEDARIM).toHaveLength(6);
    expect(Object.keys(VILNA_LAST).every((n) => MASECHTOT.some((m) => m.name === n))).toBe(true);
    for (const s of SEDARIM) expect(MASECHTOT.some((m) => m.seder === s.id)).toBe(true);
  });
  it('הדף האחרון בכל מסכת תואם את דפוס וילנא', () => {
    for (const m of MASECHTOT) expect(m.end.daf, m.name).toBe(VILNA_LAST[m.name]);
  });
  it('מסכתות מתחילות מדף ב, חוץ מתמיד, מידות וקינים', () => {
    for (const m of MASECHTOT) {
      if (['tamid', 'middot', 'kinnim'].includes(m.id)) continue;
      expect(dafimOf(m)[0], m.name).toBe(2);
    }
    expect(dafimOf(MASECHET_BY_ID.tamid)).toEqual([25, 26, 27, 28, 29, 30, 31, 32, 33]);
    expect(dafimOf(MASECHET_BY_ID.berachot)).toHaveLength(63);
    expect(dafimOf(MASECHET_BY_ID['bava-batra'])).toHaveLength(175);
  });
  it('סך הדפים (2711 של הדף היומי + דפים כב ו-כה המשותפים לקינים)', () => {
    expect(TOTAL_DAFIM).toBe(2713);
  });
  it('גימטריה', () => {
    expect(gematria(15)).toBe('טו');
    expect(gematria(16)).toBe('טז');
    expect(gematria(176)).toBe('קעו');
    expect(dafLabel(2)).toBe('ב׳');
    expect(dafLabel(157)).toBe('קנ״ז');
  });
});

describe('סימון דפים והשלמת מסכת', () => {
  beforeEach(reset);

  it('סימון דף נשמר במסד עם תאריך', async () => {
    await markLearned('berachot', 2);
    const rec = await db.pages.get('berachot:2');
    expect(rec?.learnedAt).toBeTruthy();
    expect(masechetProgress(getState().pages, MASECHET_BY_ID.berachot).learned).toBe(1);
  });

  it('מסכת מושלמת מזוהה אוטומטית רק כשכל הדפים סומנו', async () => {
    const ms = MASECHET_BY_ID.horayot;
    const dafim = dafimOf(ms);
    for (const d of dafim.slice(0, -1)) await markLearned(ms.id, d);
    let p = masechetProgress(getState().pages, ms);
    expect(p.status).toBe('started');
    expect(p.completedAt).toBeNull();
    expect(getState().celebrate).toBeNull();
    await markLearned(ms.id, dafim[dafim.length - 1]);
    p = masechetProgress(getState().pages, ms);
    expect(p.status).toBe('done');
    expect(p.percent).toBe(100);
    expect(p.completedAt).toBeTruthy();
    expect(getState().celebrate).toBe('horayot');
    expect(overview(getState().pages).done).toBe(1);
    // ביטול דף אחד – המסכת חוזרת ל"בתהליך"
    await unmarkLearned(ms.id, 5);
    p = masechetProgress(getState().pages, ms);
    expect(p.status).toBe('started');
    expect(overview(getState().pages).done).toBe(0);
  });

  it('תמיד מושלמת עם דפים כה–לג', async () => {
    for (const d of dafimOf(MASECHET_BY_ID.tamid)) await markLearned('tamid', d);
    expect(masechetProgress(getState().pages, MASECHET_BY_ID.tamid).status).toBe('done');
  });

  it('הנתונים נטענים מחדש מהמסד (כמו אחרי רענון)', async () => {
    await markLearned('shabbat', 10);
    await setNote('shabbat', 10, 'סוגיא חשובה');
    setState({ pages: {} });
    await loadLocal();
    expect(getState().pages['shabbat:10'].learnedAt).toBeTruthy();
    expect(getState().pages['shabbat:10'].note).toBe('סוגיא חשובה');
  });

  it('סטטיסטיקות כלליות מתעדכנות', async () => {
    const o0 = overview(getState().pages);
    expect(o0.learned).toBe(0);
    expect(o0.notStarted).toBe(40);
    await markLearned('yoma', 2);
    const o1 = overview(getState().pages);
    expect(o1.learned).toBe(1);
    expect(o1.remaining).toBe(2712);
    expect(o1.started).toBe(1);
    expect(o1.notStarted).toBe(39);
  });
});

describe('סימון מסכת שלמה', () => {
  beforeEach(reset);
  it('מסמן את כל הדפים, שומר תאריכים קיימים, ומזהה השלמה', async () => {
    const early = new Date(2026, 0, 5, 12);
    await markLearned('makkot', 2, early);
    const when = new Date(2026, 5, 1, 12);
    const n = await markAllLearned('makkot', when);
    expect(n).toBe(22);
    const pages = getState().pages;
    expect(pages['makkot:2'].learnedAt).toBe(early.toISOString());
    expect(pages['makkot:24'].learnedAt).toBe(when.toISOString());
    const p = masechetProgress(pages, MASECHET_BY_ID.makkot);
    expect(p.status).toBe('done');
    expect(getState().celebrate).toBe('makkot');
    expect((await db.pages.where('masechet').equals('makkot').toArray()).filter((r) => r.learnedAt)).toHaveLength(23);
  });
  it('ביטול כל הסימונים במסכת', async () => {
    await markAllLearned('makkot');
    expect(await unmarkAll('makkot')).toBe(23);
    expect(masechetProgress(getState().pages, MASECHET_BY_ID.makkot).status).toBe('not-started');
    expect(overview(getState().pages).learned).toBe(0);
  });
});

describe('היסטוריה ורצף', () => {
  beforeEach(reset);
  it('ספירה לפי יום, חודש ורצף', async () => {
    const today = new Date();
    const day = (n: number) => { const d = new Date(today); d.setDate(d.getDate() - n); d.setHours(12); return d; };
    await markLearned('sukkah', 2, day(0));
    await markLearned('sukkah', 3, day(0));
    await markLearned('sukkah', 4, day(1));
    await markLearned('sukkah', 5, day(2));
    await markLearned('sukkah', 6, day(5));
    const pages = getState().pages;
    expect(Object.values(perDay(pages)).reduce((a, b) => a + b, 0)).toBe(5);
    expect(Object.values(perMonth(pages)).reduce((a, b) => a + b, 0)).toBe(5);
    expect(currentStreak(pages, today)).toBe(3);
    expect(longestStreak(pages)).toBe(3);
  });
});

describe('גיבוי וייבוא', () => {
  beforeEach(reset);
  it('גיבוי ושחזור מלא', async () => {
    await markLearned('nazir', 2);
    await setNote('nazir', 3, 'הערה');
    const backup = JSON.stringify(await buildBackup());
    await reset();
    expect(Object.keys(getState().pages)).toHaveLength(0);
    const n = await importBackup(backup);
    expect(n).toBe(2);
    expect(getState().pages['nazir:2'].learnedAt).toBeTruthy();
    expect(getState().pages['nazir:3'].note).toBe('הערה');
  });
  it('ייבוא לא דורס סימון חדש יותר', async () => {
    await markLearned('nazir', 2);
    const old = JSON.stringify(await buildBackup());
    await new Promise((r) => setTimeout(r, 5));
    await unmarkLearned('nazir', 2);
    await importBackup(old);
    expect(getState().pages['nazir:2'].learnedAt).toBeNull();
  });
  it('קובץ לא תקין נדחה', () => {
    expect(() => parseBackup('not json')).toThrow();
    expect(() => parseBackup('{"a":1}')).toThrow();
  });
  it('מיזוג מהענן: החדש גובר', async () => {
    await markLearned('gittin', 2);
    const local = getState().pages['gittin:2'];
    await mergePages([{ ...local, learnedAt: null, updatedAt: local.updatedAt - 1 }]);
    expect(getState().pages['gittin:2'].learnedAt).toBeTruthy();
    await mergePages([{ ...local, learnedAt: null, updatedAt: local.updatedAt + 1 }]);
    expect(getState().pages['gittin:2'].learnedAt).toBeNull();
  });
});
