// כלי עזר לעברית: גימטריה למספרי דפים ותאריכים עבריים/לועזיים.

const ONES = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
const TENS = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
const HUNDREDS = ['', 'ק', 'ר', 'ש', 'ת'];

/** ממיר מספר לאותיות עבריות, למשל 15 → טו, 157 → קנז */
export function gematria(n: number): string {
  let out = '';
  let rest = n;
  while (rest >= 400) {
    out += 'ת';
    rest -= 400;
  }
  out += HUNDREDS[Math.floor(rest / 100)];
  rest %= 100;
  if (rest === 15) return out + 'טו';
  if (rest === 16) return out + 'טז';
  out += TENS[Math.floor(rest / 10)] + ONES[rest % 10];
  return out;
}

/** מספר דף בעברית עם גרש/גרשיים, למשל ב׳, קנ״ז */
export function dafLabel(n: number): string {
  const g = gematria(n);
  return g.length === 1 ? `${g}׳` : `${g.slice(0, -1)}״${g.slice(-1)}`;
}

const hebrewFmt = new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long', year: 'numeric' });

/** תאריך עברי, למשל כ״ו בכסלו תשפ״ז */
export function hebrewDate(d: Date): string {
  const parts = hebrewFmt.formatToParts(d);
  const day = Number(parts.find((p) => p.type === 'day')?.value);
  const month = parts.find((p) => p.type === 'month')?.value ?? '';
  const year = Number(parts.find((p) => p.type === 'year')?.value);
  return `${dafLabel(day)} ${month} ${dafLabel(year % 1000)}`;
}

export function gregorianDate(d: Date): string {
  return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}

/** תאריך מלא: עברי ולועזי יחד */
export function fullDate(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return `${hebrewDate(d)} (${gregorianDate(d)})`;
}

/** מפתח יום מקומי YYYY-MM-DD */
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dayKeyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

const HE_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

/** שם חודש לועזי בעברית לפי מפתח YYYY-MM, וגם החודש העברי המקביל */
export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${HE_MONTHS[m - 1]} ${y}`;
}
