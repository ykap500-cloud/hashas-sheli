import { useState } from 'react';
import { SEDARIM } from '../data/shas';
import { useAppState } from '../lib/store';
import { allProgress, type MasechetProgress, type MasechetStatus } from '../lib/stats';
import { fullDate } from '../lib/hebrew';
import { ProgressBar, CheckIcon } from '../components/ui';

type Filter = 'all' | MasechetStatus;
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'הכל' },
  { id: 'done', label: 'הושלמו' },
  { id: 'started', label: 'התחלתי' },
  { id: 'not-started', label: 'טרם התחלתי' },
];

const normalize = (s: string) => s.replace(/[״"'׳\s-]/g, '').replace(/י/g, '').replace(/ו/g, '');

export function MasechetCard({ p }: { p: MasechetProgress }) {
  const done = p.status === 'done';
  return (
    <a href={`#/m/${p.masechet.id}`} className={`m-card ${p.status}`} data-testid={`card-${p.masechet.id}`}>
      <div className="m-card-head">
        <h3>{p.masechet.name}</h3>
        {done && <span className="done-badge" title="המסכת הושלמה"><CheckIcon size={14} /></span>}
      </div>
      <ProgressBar percent={p.percent} done={done} size="sm" />
      <div className="m-card-stats">
        <span><b>{p.learned}</b> מתוך {p.total} דפים</span>
        <span className="pct">{p.percent}%</span>
      </div>
      <div className="m-card-foot muted">
        {done ? `הושלמה ${fullDate(p.completedAt!)}` : p.learned ? `נותרו ${p.remaining} דפים` : 'טרם התחלתי'}
      </div>
    </a>
  );
}

export function MasechtotScreen() {
  const { pages } = useAppState();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const all = allProgress(pages);
  const nq = normalize(q);
  const visible = all.filter((p) => (filter === 'all' || p.status === filter) && (!nq || normalize(p.masechet.name).includes(nq)));
  const counts: Record<Filter, number> = {
    all: all.length,
    done: all.filter((p) => p.status === 'done').length,
    started: all.filter((p) => p.status === 'started').length,
    'not-started': all.filter((p) => p.status === 'not-started').length,
  };

  return (
    <div className="screen">
      <h1 className="screen-title">מסכתות הש״ס</h1>
      <div className="toolbar">
        <input
          className="search"
          type="search"
          placeholder="חיפוש מסכת…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="חיפוש מסכת"
        />
        <div className="chips" role="tablist">
          {FILTERS.map((f) => (
            <button key={f.id} className={`chip ${filter === f.id ? 'active' : ''}`} onClick={() => setFilter(f.id)}>
              {f.label} <span className="chip-count">{counts[f.id]}</span>
            </button>
          ))}
        </div>
      </div>

      {SEDARIM.map((s) => {
        const list = visible.filter((p) => p.masechet.seder === s.id);
        if (!list.length) return null;
        const learned = all.filter((p) => p.masechet.seder === s.id).reduce((a, p) => a + p.learned, 0);
        const total = all.filter((p) => p.masechet.seder === s.id).reduce((a, p) => a + p.total, 0);
        return (
          <section key={s.id} className="seder">
            <div className="seder-head">
              <h2>{s.name}</h2>
              <span className="muted">{learned} מתוך {total} דפים</span>
            </div>
            <div className="m-grid">
              {list.map((p) => <MasechetCard key={p.masechet.id} p={p} />)}
            </div>
          </section>
        );
      })}
      {!visible.length && <p className="empty">לא נמצאו מסכתות מתאימות.</p>}
    </div>
  );
}
