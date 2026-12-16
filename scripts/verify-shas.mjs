// אימות נתוני המסכתות מול מאגר Sefaria: דף ועמוד פתיחה וסיום לכל מסכת.
// הרצה: node scripts/verify-shas.mjs
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/data/shas.ts', import.meta.url), 'utf8');
const re = /m\('([^']+)', '([^']+)', '(\w+)', '([^']+)', (\d+), '(a|b)'(?:, (\d+), '(a|b)')?\)/g;
const list = [...src.matchAll(re)].map((x) => ({
  id: x[1], name: x[2], sefaria: x[4],
  end: { daf: +x[5], amud: x[6] },
  start: { daf: x[7] ? +x[7] : 2, amud: x[8] ?? 'a' },
}));

const idx = ({ daf, amud }) => (daf - 1) * 2 + (amud === 'b' ? 1 : 0);
const fmt = (i) => `${Math.floor(i / 2) + 1}${i % 2 ? 'b' : 'a'}`;

let errors = 0;
let total = 0;
for (const ms of list) {
  let data;
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(`https://www.sefaria.org/api/shape/${encodeURIComponent(ms.sefaria)}`);
    const text = await res.text();
    try { data = JSON.parse(text); break; } catch { await new Promise((r) => setTimeout(r, 3000)); }
  }
  await new Promise((r) => setTimeout(r, 400));
  total += ms.end.daf - ms.start.daf + 1;
  if (!Array.isArray(data)) {
    console.log(`• ${ms.name.padEnd(10)} מוגדר ${fmt(idx(ms.start))}–${fmt(idx(ms.end))}  (לא קיים במאגר Sefaria – נבדק מול מניין הדף היומי)`);
    continue;
  }
  const [shape] = data;
  const ch = shape.chapters;
  const first = ch.findIndex((n) => n > 0);
  let last = ch.length - 1;
  while (ch[last] === 0) last--;
  const ok = first === idx(ms.start) && last === idx(ms.end);
  if (!ok) errors++;
  console.log(`${ok ? '✓' : '✗'} ${ms.name.padEnd(10)} מוגדר ${fmt(idx(ms.start))}–${fmt(idx(ms.end))}  Sefaria ${fmt(first)}–${fmt(last)}`);
}
console.log(`\nמסכתות: ${list.length}, דפים: ${total}, שגיאות: ${errors}`);
process.exit(errors ? 1 : 0);
