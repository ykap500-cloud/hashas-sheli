// נתוני כל מסכתות הש"ס הבבלי לפי דפוס וילנא.
// start/end: הדף והעמוד שבו המסכת מתחילה ומסתיימת בדפוס וילנא.
// הנתונים אומתו מול מאגר Sefaria (ראו scripts/verify-shas.mjs).

export type Amud = 'a' | 'b';

export interface Masechet {
  id: string;
  name: string;
  seder: SederId;
  start: { daf: number; amud: Amud };
  end: { daf: number; amud: Amud };
  /** שם המסכת במאגר Sefaria – לצורך אימות בלבד */
  sefaria: string;
}

export type SederId = 'zeraim' | 'moed' | 'nashim' | 'nezikin' | 'kodashim' | 'taharot';

export const SEDARIM: { id: SederId; name: string }[] = [
  { id: 'zeraim', name: 'סדר זרעים' },
  { id: 'moed', name: 'סדר מועד' },
  { id: 'nashim', name: 'סדר נשים' },
  { id: 'nezikin', name: 'סדר נזיקין' },
  { id: 'kodashim', name: 'סדר קדשים' },
  { id: 'taharot', name: 'סדר טהרות' },
];

const m = (
  id: string,
  name: string,
  seder: SederId,
  sefaria: string,
  endDaf: number,
  endAmud: Amud,
  startDaf = 2,
  startAmud: Amud = 'a',
): Masechet => ({
  id,
  name,
  seder,
  sefaria,
  start: { daf: startDaf, amud: startAmud },
  end: { daf: endDaf, amud: endAmud },
});

export const MASECHTOT: Masechet[] = [
  // סדר זרעים
  m('berachot', 'ברכות', 'zeraim', 'Berakhot', 64, 'a'),
  // סדר מועד
  m('shabbat', 'שבת', 'moed', 'Shabbat', 157, 'b'),
  m('eruvin', 'עירובין', 'moed', 'Eruvin', 105, 'a'),
  m('pesachim', 'פסחים', 'moed', 'Pesachim', 121, 'b'),
  m('shekalim', 'שקלים', 'moed', 'Shekalim', 22, 'b'),
  m('yoma', 'יומא', 'moed', 'Yoma', 88, 'a'),
  m('sukkah', 'סוכה', 'moed', 'Sukkah', 56, 'b'),
  m('beitzah', 'ביצה', 'moed', 'Beitzah', 40, 'b'),
  m('rosh-hashanah', 'ראש השנה', 'moed', 'Rosh Hashanah', 35, 'a'),
  m('taanit', 'תענית', 'moed', 'Taanit', 31, 'a'),
  m('megillah', 'מגילה', 'moed', 'Megillah', 32, 'a'),
  m('moed-katan', 'מועד קטן', 'moed', 'Moed Katan', 29, 'a'),
  m('chagigah', 'חגיגה', 'moed', 'Chagigah', 27, 'a'),
  // סדר נשים
  m('yevamot', 'יבמות', 'nashim', 'Yevamot', 122, 'b'),
  m('ketubot', 'כתובות', 'nashim', 'Ketubot', 112, 'b'),
  m('nedarim', 'נדרים', 'nashim', 'Nedarim', 91, 'b'),
  m('nazir', 'נזיר', 'nashim', 'Nazir', 66, 'b'),
  m('sotah', 'סוטה', 'nashim', 'Sotah', 49, 'b'),
  m('gittin', 'גיטין', 'nashim', 'Gittin', 90, 'b'),
  m('kiddushin', 'קידושין', 'nashim', 'Kiddushin', 82, 'b'),
  // סדר נזיקין
  m('bava-kamma', 'בבא קמא', 'nezikin', 'Bava Kamma', 119, 'b'),
  m('bava-metzia', 'בבא מציעא', 'nezikin', 'Bava Metzia', 119, 'a'),
  m('bava-batra', 'בבא בתרא', 'nezikin', 'Bava Batra', 176, 'b'),
  m('sanhedrin', 'סנהדרין', 'nezikin', 'Sanhedrin', 113, 'b'),
  m('makkot', 'מכות', 'nezikin', 'Makkot', 24, 'b'),
  m('shevuot', 'שבועות', 'nezikin', 'Shevuot', 49, 'b'),
  m('avodah-zarah', 'עבודה זרה', 'nezikin', 'Avodah Zarah', 76, 'b'),
  m('horayot', 'הוריות', 'nezikin', 'Horayot', 14, 'a'),
  // סדר קדשים
  m('zevachim', 'זבחים', 'kodashim', 'Zevachim', 120, 'b'),
  m('menachot', 'מנחות', 'kodashim', 'Menachot', 110, 'a'),
  m('chullin', 'חולין', 'kodashim', 'Chullin', 142, 'a'),
  m('bechorot', 'בכורות', 'kodashim', 'Bekhorot', 61, 'a'),
  m('arachin', 'ערכין', 'kodashim', 'Arakhin', 34, 'a'),
  m('temurah', 'תמורה', 'kodashim', 'Temurah', 34, 'a'),
  m('keritot', 'כריתות', 'kodashim', 'Keritot', 28, 'b'),
  m('meilah', 'מעילה', 'kodashim', 'Meilah', 22, 'a'),
  m('tamid', 'תמיד', 'kodashim', 'Tamid', 33, 'b', 25, 'b'),
  m('middot', 'מידות', 'kodashim', 'Middot', 37, 'b', 34, 'a'),
  m('kinnim', 'קינים', 'kodashim', 'Kinnim', 25, 'a', 22, 'a'),
  // סדר טהרות
  m('niddah', 'נידה', 'taharot', 'Niddah', 73, 'a'),
];

/** רשימת מספרי הדפים של מסכת (כולל דף פתיחה ודף סיום) */
export function dafimOf(ms: Masechet): number[] {
  const list: number[] = [];
  for (let d = ms.start.daf; d <= ms.end.daf; d++) list.push(d);
  return list;
}

export const MASECHET_BY_ID: Record<string, Masechet> = Object.fromEntries(
  MASECHTOT.map((x) => [x.id, x]),
);

export const TOTAL_DAFIM = MASECHTOT.reduce((s, x) => s + dafimOf(x).length, 0);

export function pageKey(masechetId: string, daf: number) {
  return `${masechetId}:${daf}`;
}
