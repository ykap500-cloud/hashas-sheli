import { dafimOf } from '../data/shas';
import { useAppState } from '../lib/store';
import { allProgress, currentStreak, isLearned, learnedList, learnedToday, overview } from '../lib/stats';
import { dafLabel, fullDate, hebrewDate } from '../lib/hebrew';
import { ProgressBar, StatCard, fmtNum } from '../components/ui';
import { MASECHET_BY_ID } from '../data/shas';

export function Dashboard() {
  const { pages, settings } = useAppState();
  const o = overview(pages);
  const today = learnedToday(pages);
  const goal = settings.dailyGoal;
  const goalMet = today >= goal;
  const streak = currentStreak(pages);
  const progress = allProgress(pages);
  const completed = progress.filter((p) => p.status === 'done').sort((a, b) => (b.completedAt! > a.completedAt! ? 1 : -1));

  // המשך לימוד: המסכת האחרונה שבה נלמד דף, והדף הבא שטרם נלמד בה
  const last = learnedList(pages)[0];
  let resume: { id: string; name: string; daf: number } | null = null;
  if (last) {
    const ms = MASECHET_BY_ID[last.masechet];
    const next = dafimOf(ms).find((d) => d > last.daf && !isLearned(pages, ms.id, d)) ?? dafimOf(ms).find((d) => !isLearned(pages, ms.id, d));
    if (next) resume = { id: ms.id, name: ms.name, daf: next };
  }

  return (
    <div className="screen">
      <section className="hero">
        <div className="hero-date">{hebrewDate(new Date())}</div>
        <h1>ההתקדמות שלי בש״ס</h1>
        <div className="hero-percent">
          <span className="big">{o.percent}%</span>
          <span className="muted">{fmtNum(o.learned)} מתוך {fmtNum(o.total)} דפים</span>
        </div>
        <ProgressBar percent={o.percent} size="lg" />
        {resume && (
          <a className="btn btn-gold resume" href={`#/m/${resume.id}`}>
            להמשך לימוד: {resume.name} דף {dafLabel(resume.daf)} ←
          </a>
        )}
        {!last && (
          <a className="btn btn-gold resume" href="#/masechtot">בחר מסכת והתחל ללמוד ←</a>
        )}
      </section>

      <section className="stats-grid">
        <StatCard label="דפים שלמדתי" value={fmtNum(o.learned)} accent="green" />
        <StatCard label="דפים שנותרו" value={fmtNum(o.remaining)} accent="blue" />
        <StatCard label="אחוז התקדמות" value={`${o.percent}%`} accent="gold" />
        <StatCard label="מסכתות שהושלמו" value={o.done} sub="מתוך 40" accent="green" />
        <StatCard label="מסכתות בתהליך" value={o.started} accent="gold" />
        <StatCard label="טרם התחלתי" value={o.notStarted} accent="blue" />
      </section>

      <section className="panel goal-panel">
        <div>
          <h2>היעד היומי</h2>
          <p className="muted">יעד: {goal === 1 ? 'דף אחד' : `${goal} דפים`} ביום · <a href="#/settings">שינוי</a></p>
        </div>
        <div className={`goal-status ${goalMet ? 'met' : ''}`}>
          <span className="goal-count">{today} <small>מתוך {goal}</small></span>
          <span>{goalMet ? 'עמדת ביעד היום! ✓' : today ? `עוד ${goal - today} להשלמת היעד` : 'עוד לא למדת היום'}</span>
        </div>
        <div className="streak">
          <span className="goal-count">{streak}</span>
          <span>{streak === 1 ? 'יום לימוד ברצף' : 'ימי לימוד ברצף'}</span>
        </div>
      </section>

      {completed.length > 0 && (
        <section className="panel">
          <h2>מסכתות שהושלמו</h2>
          <ul className="completed-list">
            {completed.map((p) => (
              <li key={p.masechet.id}>
                <a href={`#/m/${p.masechet.id}`}>
                  <span className="done-badge">✓</span>
                  <strong>{p.masechet.name}</strong>
                  <span className="muted">סיום: {fullDate(p.completedAt!)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
