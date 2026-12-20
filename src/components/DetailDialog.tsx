// חלון פירוט שנפתח בלחיצה על כרטיס בלוח הבקרה: מה נלמד, מה נשאר, ובאילו מסכתות.
import { SEDARIM, dafimOf, pageKey } from '../data/shas';
import type { MasechetProgress, PagesMap } from '../lib/stats';
import { dafLabel, fullDate } from '../lib/hebrew';
import { Modal, ProgressBar, fmtNum } from './ui';

export type DetailKind = 'learned' | 'remaining' | 'percent' | 'done' | 'started' | 'notStarted';

const TITLES: Record<DetailKind, string> = {
  learned: 'דפים שלמדתי – לפי מסכת',
  remaining: 'דפים שנותרו – לפי מסכת',
  percent: 'אחוז התקדמות – לפי סדר ומסכת',
  done: 'מסכתות שהושלמו',
  started: 'מסכתות בתהליך',
  notStarted: 'מסכתות שטרם התחלתי',
};

function nextDaf(pages: PagesMap, p: MasechetProgress) {
  return dafimOf(p.masechet).find((d) => !pages[pageKey(p.masechet.id, d)]?.learnedAt);
}

function Row({ p, onGo, children }: { p: MasechetProgress; onGo: () => void; children: React.ReactNode }) {
  return (
    <li>
      <a href={`#/m/${p.masechet.id}`} className={`detail-row ${p.status}`} onClick={onGo}>
        <div className="detail-row-top">
          <strong>{p.masechet.name}</strong>
          <span className="detail-row-info">{children}</span>
        </div>
        <ProgressBar percent={p.percent} done={p.status === 'done'} size="sm" />
      </a>
    </li>
  );
}

export function DetailDialog({ kind, progress, pages, onClose }: { kind: DetailKind | null; progress: MasechetProgress[]; pages: PagesMap; onClose: () => void }) {
  if (!kind) return null;

  const filter: Record<DetailKind, (p: MasechetProgress) => boolean> = {
    learned: (p) => p.learned > 0,
    remaining: (p) => p.remaining > 0,
    percent: () => true,
    done: (p) => p.status === 'done',
    started: (p) => p.status === 'started',
    notStarted: (p) => p.status === 'not-started',
  };
  const list = progress.filter(filter[kind]);
  const sum = (f: (p: MasechetProgress) => number, l = list) => l.reduce((a, p) => a + f(p), 0);

  const info = (p: MasechetProgress) => {
    const nd = nextDaf(pages, p);
    switch (kind) {
      case 'learned': return <>{p.learned} מתוך {p.total} דפים</>;
      case 'remaining': return <>נותרו <b>{p.remaining}</b> מתוך {p.total}{p.learned > 0 && nd ? ` · הבא: דף ${dafLabel(nd)}` : ''}</>;
      case 'percent': return <><b>{p.percent}%</b> · {p.learned} מתוך {p.total}</>;
      case 'done': return <>סיום: {fullDate(p.completedAt!)}</>;
      case 'started': return <>{p.learned} מתוך {p.total} · נותרו <b>{p.remaining}</b>{nd ? ` · הבא: דף ${dafLabel(nd)}` : ''}</>;
      case 'notStarted': return <>{p.total} דפים</>;
    }
  };

  const summary: Record<DetailKind, string> = {
    learned: `סה״כ ${fmtNum(sum((p) => p.learned))} דפים ב-${list.length} מסכתות`,
    remaining: `סה״כ נותרו ${fmtNum(sum((p) => p.remaining))} דפים ב-${list.length} מסכתות`,
    percent: '',
    done: `${list.length} מתוך 40 מסכתות`,
    started: `${list.length} מסכתות · נותרו בהן ${fmtNum(sum((p) => p.remaining))} דפים`,
    notStarted: `${list.length} מסכתות · ${fmtNum(sum((p) => p.total))} דפים`,
  };

  return (
    <Modal open onClose={onClose} label={TITLES[kind]}>
      <div className="detail">
        <div className="detail-head">
          <h3 className="modal-title">{TITLES[kind]}</h3>
          <button className="detail-close" onClick={onClose} aria-label="סגירה" data-autofocus>✕</button>
        </div>
        {summary[kind] && <p className="muted detail-summary">{summary[kind]}</p>}
        <div className="detail-body">
          {!list.length && <p className="empty">{kind === 'done' ? 'עדיין לא הושלמה מסכת. בהצלחה!' : kind === 'started' ? 'אין כרגע מסכתות בתהליך.' : kind === 'learned' ? 'עדיין לא סימנת דפים.' : 'אין מה להציג.'}</p>}
          {SEDARIM.map((s) => {
            const items = list.filter((p) => p.masechet.seder === s.id);
            if (!items.length) return null;
            const all = progress.filter((p) => p.masechet.seder === s.id);
            const sLearned = sum((p) => p.learned, all);
            const sTotal = sum((p) => p.total, all);
            const sPct = Math.floor((sLearned / sTotal) * 1000) / 10;
            return (
              <section key={s.id} className="detail-seder">
                <div className="detail-seder-head">
                  <h4>{s.name}</h4>
                  <span className="muted small">
                    {kind === 'remaining' ? `נותרו ${fmtNum(sum((p) => p.remaining, items))} דפים` : kind === 'learned' ? `${fmtNum(sum((p) => p.learned, items))} דפים` : `${sPct}% · ${fmtNum(sLearned)} מתוך ${fmtNum(sTotal)}`}
                  </span>
                </div>
                {kind === 'percent' && <ProgressBar percent={sPct} done={sPct === 100} size="md" />}
                <ul className="detail-list">
                  {items.map((p) => <Row key={p.masechet.id} p={p} onGo={onClose}>{info(p)}</Row>)}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
