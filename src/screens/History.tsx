import { MASECHET_BY_ID } from '../data/shas';
import { useAppState } from '../lib/store';
import { allProgress, currentStreak, learnedList, longestStreak, perDay, perMonth } from '../lib/stats';
import { dafLabel, dayKey, dayKeyToDate, fullDate, hebrewDate, monthLabel } from '../lib/hebrew';
import { StatCard } from '../components/ui';

export function HistoryScreen() {
  const { pages, settings } = useAppState();
  const days = perDay(pages);
  const months = perMonth(pages);
  const list = learnedList(pages);
  const completed = allProgress(pages).filter((p) => p.status === 'done').sort((a, b) => (b.completedAt! > a.completedAt! ? 1 : -1));

  // 30 הימים האחרונים לגרף
  const last30: { key: string; n: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    last30.push({ key, n: days[key] ?? 0 });
  }
  const max = Math.max(settings.dailyGoal, ...last30.map((x) => x.n), 1);
  const activeDays = Object.keys(days).length;
  const goalDays = Object.values(days).filter((n) => n >= settings.dailyGoal).length;

  // קיבוץ יומן לפי יום
  const byDay = new Map<string, typeof list>();
  for (const r of list.slice(0, 300)) {
    const k = dayKey(new Date(r.learnedAt!));
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k)!.push(r);
  }

  return (
    <div className="screen">
      <h1 className="screen-title">היסטוריית לימוד</h1>
      <section className="stats-grid">
        <StatCard label="רצף נוכחי" value={currentStreak(pages)} sub="ימים" accent="gold" />
        <StatCard label="הרצף הארוך ביותר" value={longestStreak(pages)} sub="ימים" accent="gold" />
        <StatCard label="ימי לימוד" value={activeDays} accent="blue" />
        <StatCard label="ימים שעמדתי ביעד" value={goalDays} accent="green" />
      </section>

      <section className="panel">
        <h2>דפים ביום – 30 הימים האחרונים</h2>
        <div className="bars" aria-label="גרף דפים ליום">
          <div className="goal-line" style={{ bottom: `${(settings.dailyGoal / max) * 100}%` }} title="היעד היומי" />
          {last30.map((x) => (
            <div key={x.key} className="bar-col" title={`${hebrewDate(dayKeyToDate(x.key))}: ${x.n} דפים`}>
              <div className={`bar ${x.n >= settings.dailyGoal ? 'met' : ''}`} style={{ height: `${(x.n / max) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="bars-legend muted small"><span>לפני 30 יום</span><span>היום</span></div>
      </section>

      <div className="two-col">
        <section className="panel">
          <h2>דפים בכל חודש</h2>
          {Object.keys(months).length ? (
            <table className="table">
              <thead><tr><th>חודש</th><th>דפים</th></tr></thead>
              <tbody>
                {Object.entries(months).sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([k, n]) => (
                  <tr key={k}><td>{monthLabel(k)}</td><td><b>{n}</b></td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="empty">עדיין אין נתונים.</p>}
        </section>
        <section className="panel">
          <h2>תאריכי סיום מסכתות</h2>
          {completed.length ? (
            <table className="table">
              <thead><tr><th>מסכת</th><th>תאריך סיום</th></tr></thead>
              <tbody>
                {completed.map((p) => (
                  <tr key={p.masechet.id}><td><a href={`#/m/${p.masechet.id}`}>{p.masechet.name}</a></td><td>{fullDate(p.completedAt!)}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="empty">עדיין לא הושלמה מסכת. בהצלחה!</p>}
        </section>
      </div>

      <section className="panel">
        <h2>יומן לימוד</h2>
        {byDay.size ? (
          <div className="journal">
            {[...byDay.entries()].map(([k, recs]) => (
              <div key={k} className="journal-day">
                <div className="journal-date">
                  <strong>{hebrewDate(dayKeyToDate(k))}</strong>
                  <span className="muted small">{dayKeyToDate(k).toLocaleDateString('he-IL')} · {recs.length} דפים</span>
                </div>
                <div className="journal-items">
                  {recs.map((r) => (
                    <a key={r.key} href={`#/m/${r.masechet}`} className="pill">{MASECHET_BY_ID[r.masechet].name} {dafLabel(r.daf)}</a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : <p className="empty">כאן יופיע כל דף שתלמד, לפי תאריך.</p>}
      </section>
    </div>
  );
}
