import { useRef, useState } from 'react';
import { setDailyGoal, useAppState } from '../lib/store';
import { downloadBackup, importBackup } from '../lib/backup';
import { signIn, signOut } from '../lib/cloud';
import { learnedToday } from '../lib/stats';

/** מוחק את הגרסה השמורה בזיכרון המטמון וטוען מחדש מהשרת. הנתונים שלך לא נמחקים. */
async function forceUpdate() {
  try {
    const regs = await navigator.serviceWorker?.getRegistrations();
    await Promise.all((regs ?? []).map((r) => r.unregister()));
    const keys = await caches?.keys();
    await Promise.all((keys ?? []).map((k) => caches.delete(k)));
  } finally {
    location.reload();
  }
}

const PRESETS = [
  { n: 1, label: 'דף אחד ביום' },
  { n: 2, label: 'שני דפים ביום' },
  { n: 3, label: 'שלושה דפים ביום' },
];

export function SettingsScreen() {
  const { settings, user, cloudAvailable, sync, pages, signingIn, authError } = useAppState();
  const [custom, setCustom] = useState(String(settings.dailyGoal));
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const isPreset = PRESETS.some((p) => p.n === settings.dailyGoal);
  const today = learnedToday(pages);

  const onImport = async (file: File) => {
    setBusy(true);
    try {
      const n = await importBackup(await file.text());
      setMsg({ ok: true, text: n ? `הגיבוי יובא בהצלחה – עודכנו ${n} דפים.` : 'הגיבוי נקרא בהצלחה. כל הנתונים שבו כבר קיימים באפליקציה.' });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="screen">
      <h1 className="screen-title">יעדים והגדרות</h1>

      <section className="panel">
        <h2>יעד יומי</h2>
        <p className="muted">היום למדת {today} {today === 1 ? 'דף' : 'דפים'} – {today >= settings.dailyGoal ? 'עמדת ביעד ✓' : `היעד: ${settings.dailyGoal}`}</p>
        <div className="goal-options">
          {PRESETS.map((p) => (
            <button key={p.n} className={`goal-option ${settings.dailyGoal === p.n ? 'active' : ''}`} onClick={() => { void setDailyGoal(p.n); setCustom(String(p.n)); }}>
              {p.label}
            </button>
          ))}
          <div className={`goal-option custom ${!isPreset ? 'active' : ''}`}>
            <span>יעד אישי:</span>
            <input type="number" min={1} max={50} value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="יעד אישי" />
            <button className="btn btn-small btn-primary" onClick={() => { const n = Math.round(Number(custom)); if (n >= 1 && n <= 50) void setDailyGoal(n); }}>קבע</button>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>סנכרון בין מכשירים</h2>
        {!cloudAvailable ? (
          <p className="muted">הסנכרון לענן עדיין לא הוגדר. הנתונים נשמרים במכשיר זה, ומומלץ להוריד גיבוי מדי פעם.</p>
        ) : user ? (
          <div className="account">
            {user.photo && <img src={user.photo} alt="" width={44} height={44} referrerPolicy="no-referrer" />}
            <div>
              <strong>{user.name}</strong>
              <div className="muted small">{user.email}</div>
              <div className="small">{sync === 'synced' ? '✓ כל הנתונים מסונכרנים לענן' : sync === 'connecting' ? 'מסנכרן…' : sync === 'offline' ? 'אין חיבור לאינטרנט – השינויים יסונכרנו כשהחיבור יחזור' : 'יש בעיה בסנכרון – הנתונים נשמרים במכשיר וינסו שוב'}</div>
            </div>
            <button className="btn btn-ghost" onClick={() => void signOut()}>התנתקות</button>
          </div>
        ) : (
          <>
            <p className="muted">התחבר עם חשבון Google כדי שההתקדמות תישמר בענן ותופיע גם בטלפון וגם במחשב. סימונים שכבר עשית במכשיר הזה יעלו לחשבון.</p>
            <button className="btn btn-google" disabled={signingIn} onClick={() => void signIn()}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              {signingIn ? 'מתחבר…' : 'התחברות עם Google'}
            </button>
            {authError && <p className="msg err" role="alert">{authError}</p>}
          </>
        )}
      </section>

      <section className="panel">
        <h2>גיבוי ושחזור</h2>
        <p className="muted">הורד קובץ גיבוי עם כל הסימונים, התאריכים וההערות. ייבוא גיבוי ממזג אותו עם הנתונים הקיימים ואינו מוחק דבר.</p>
        <div className="btn-row">
          <button className="btn btn-primary" onClick={() => void downloadBackup()}>⬇ הורדת גיבוי לקובץ</button>
          <button className="btn btn-ghost" disabled={busy} onClick={() => fileRef.current?.click()}>⬆ ייבוא גיבוי</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden data-testid="import-input" onChange={(e) => e.target.files?.[0] && void onImport(e.target.files[0])} />
        </div>
        {msg && <p className={`msg ${msg.ok ? 'ok' : 'err'}`} role="status">{msg.text}</p>}
      </section>

      <section className="panel">
        <h2>התקנה כאפליקציה</h2>
        <ul className="install-help">
          <li><b>אנדרואיד (Chrome):</b> תפריט ⋮ ← „הוספה למסך הבית" או „התקנת אפליקציה".</li>
          <li><b>אייפון (Safari):</b> כפתור השיתוף ⎙ ← „הוסף למסך הבית".</li>
          <li><b>מחשב (Chrome / Edge):</b> סמל ההתקנה בצד שורת הכתובת ← „התקן".</li>
        </ul>
      </section>

      <div className="center">
        <p className="muted small">הש״ס שלי · גרסה {__APP_VERSION__} · מספור הדפים לפי דפוס וילנא</p>
        <button className="btn btn-ghost btn-small" onClick={() => void forceUpdate()}>⟳ טען את הגרסה העדכנית</button>
      </div>
    </div>
  );
}
