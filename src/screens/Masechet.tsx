import { useState } from 'react';
import { MASECHET_BY_ID, SEDARIM, dafimOf, pageKey } from '../data/shas';
import { markAllLearned, markLearned, setNote, unmarkAll, unmarkLearned, useAppState } from '../lib/store';
import { masechetProgress } from '../lib/stats';
import { dafLabel, dayKey, dayKeyToDate, fullDate } from '../lib/hebrew';
import { CheckIcon, ConfirmDialog, Modal, ProgressBar } from '../components/ui';

type Filter = 'all' | 'unlearned' | 'learned';

function NoteDialog({ open, title, initial, onSave, onClose }: { open: boolean; title: string; initial: string; onSave: (t: string) => void; onClose: () => void }) {
  const [text, setText] = useState(initial);
  return (
    <Modal open={open} onClose={onClose} label={title}>
      <h3 className="modal-title">{title}</h3>
      <textarea className="note-input" data-autofocus value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="הערה אישית לדף…" />
      <div className="modal-actions">
        <button className="btn btn-ghost" onClick={onClose}>ביטול</button>
        <button className="btn btn-primary" onClick={() => onSave(text)}>שמירה</button>
      </div>
    </Modal>
  );
}

function MarkAllDialog({ name, count, onConfirm, onClose }: { name: string; count: number; onConfirm: (d: Date) => void; onClose: () => void }) {
  const today = dayKey(new Date());
  const [date, setDate] = useState(today);
  return (
    <Modal open onClose={onClose} label="סימון כל המסכת">
      <h3 className="modal-title">סימון כל המסכת כנלמדה</h3>
      <div className="modal-body">
        לסמן את כל {count} הדפים שטרם סומנו במסכת {name}?
        <label className="date-field">
          תאריך הלימוד:
          <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} data-testid="mark-all-date" />
        </label>
        <span className="muted small">דפים שכבר סימנת ישמרו על התאריך שלהם.</span>
      </div>
      <div className="modal-actions">
        <button className="btn btn-ghost" data-autofocus onClick={onClose}>ביטול</button>
        <button className="btn btn-primary" onClick={() => { const d = dayKeyToDate(date || today); d.setHours(12); onConfirm(d); }}>✓ סמן את כל המסכת</button>
      </div>
    </Modal>
  );
}

function UnmarkAllDialog({ name, count, onConfirm, onClose }: { name: string; count: number; onConfirm: () => void; onClose: () => void }) {
  const [typed, setTyped] = useState('');
  const ok = typed.trim() === name;
  return (
    <Modal open onClose={onClose} label="ביטול כל הסימונים">
      <h3 className="modal-title">ביטול כל הסימונים במסכת</h3>
      <div className="modal-body">
        פעולה זו תבטל את הסימון של {count} דפים במסכת {name}, כולל תאריכי הלימוד שלהם.
        <label className="date-field">
          לאישור, הקלד את שם המסכת: <b>{name}</b>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} data-testid="unmark-all-name" />
        </label>
      </div>
      <div className="modal-actions">
        <button className="btn btn-ghost" data-autofocus onClick={onClose}>לא, השאר את הסימונים</button>
        <button className="btn btn-danger" disabled={!ok} onClick={onConfirm}>בטל את כל הסימונים</button>
      </div>
    </Modal>
  );
}

export function MasechetScreen({ id }: { id: string }) {
  const { pages } = useAppState();
  const ms = MASECHET_BY_ID[id];
  const p = masechetProgress(pages, ms);
  const [filter, setFilter] = useState<Filter>('all');
  const [confirmDaf, setConfirmDaf] = useState<number | null>(null);
  const [noteDaf, setNoteDaf] = useState<number | null>(null);
  const [bulk, setBulk] = useState<'mark' | 'unmark' | null>(null);
  const done = p.status === 'done';
  const seder = SEDARIM.find((s) => s.id === ms.seder)!;

  const dafim = dafimOf(ms).filter((d) => {
    const l = !!pages[pageKey(id, d)]?.learnedAt;
    return filter === 'all' || (filter === 'learned' ? l : !l);
  });
  const nextDaf = dafimOf(ms).find((d) => !pages[pageKey(id, d)]?.learnedAt);

  const onToggle = (daf: number) => {
    if (pages[pageKey(id, daf)]?.learnedAt) setConfirmDaf(daf); // ביטול – רק דרך חלון אישור
    else void markLearned(id, daf); // סימון – לחיצה אחת
  };

  const startNote = ms.start.daf !== 2 || ms.start.amud !== 'a'
    ? `המסכת מתחילה בדף ${dafLabel(ms.start.daf)} עמוד ${ms.start.amud === 'a' ? 'א' : 'ב'}`
    : null;

  return (
    <div className="screen">
      <a href="#/masechtot" className="back">→ כל המסכתות</a>
      <section className={`m-header ${done ? 'done' : ''}`}>
        <div className="m-header-top">
          <div>
            <div className="muted">{seder.name}</div>
            <h1>מסכת {ms.name}</h1>
            <div className="muted small">
              דף {dafLabel(ms.start.daf)}{ms.start.amud === 'b' ? ' ע״ב' : ''} – דף {dafLabel(ms.end.daf)} {ms.end.amud === 'a' ? 'ע״א' : 'ע״ב'}
              {startNote && ` · ${startNote}`}
            </div>
          </div>
          <div className="m-header-pct">
            <span className="big">{p.percent}%</span>
          </div>
        </div>
        <ProgressBar percent={p.percent} done={done} size="lg" />
        <div className="m-header-stats">
          <span>סה״כ <b>{p.total}</b> דפים</span>
          <span>למדתי <b>{p.learned}</b></span>
          <span>נותרו <b>{p.remaining}</b></span>
        </div>
        {done && (
          <div className="mazal-tov" role="status">
            <CheckIcon size={22} />
            <div>
              <strong>מזל טוב! סיימת את מסכת {ms.name}</strong>
              <div>תאריך סיום: {fullDate(p.completedAt!)}</div>
            </div>
          </div>
        )}
      </section>

      <div className="toolbar">
        <div className="chips">
          {([['all', 'כל הדפים'], ['unlearned', 'דפים שלא למדתי'], ['learned', 'דפים שלמדתי']] as const).map(([f, label]) => (
            <button key={f} className={`chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{label}</button>
          ))}
        </div>
        {nextDaf && (
          <div className="btn-row">
            <button className="btn btn-primary" onClick={() => void markLearned(id, nextDaf)}>
              ✓ סמן את דף {dafLabel(nextDaf)} כנלמד
            </button>
            <button className="btn btn-ghost" onClick={() => setBulk('mark')}>✓✓ סמן את כל המסכת</button>
          </div>
        )}
      </div>

      <ul className="daf-list">
        {dafim.map((d) => {
          const rec = pages[pageKey(id, d)];
          const learned = !!rec?.learnedAt;
          return (
            <li key={d} className={`daf-row ${learned ? 'learned' : ''}`} data-testid={`daf-${d}`}>
              <button
                className="daf-toggle"
                onClick={() => onToggle(d)}
                aria-pressed={learned}
                aria-label={learned ? `דף ${dafLabel(d)} נלמד – לחץ לביטול הסימון` : `סמן את דף ${dafLabel(d)} כנלמד`}
              >
                <span className="circle">{learned && <CheckIcon />}</span>
                <span className="daf-name">דף {dafLabel(d)}</span>
              </button>
              <div className="daf-meta">
                {learned && <span className="daf-date">{fullDate(rec!.learnedAt!)}</span>}
                {rec?.note && <span className="daf-note" title={rec.note}>{rec.note}</span>}
              </div>
              <button className={`note-btn ${rec?.note ? 'has' : ''}`} onClick={() => setNoteDaf(d)} aria-label={`הערה לדף ${dafLabel(d)}`} title="הערה אישית">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" /></svg>
              </button>
            </li>
          );
        })}
      </ul>
      {!dafim.length && <p className="empty">{filter === 'unlearned' ? 'למדת את כל הדפים במסכת! 🎉' : 'עוד לא סימנת דפים במסכת זו.'}</p>}

      {p.learned > 0 && (
        <div className="center">
          <button className="link-danger" onClick={() => setBulk('unmark')}>ביטול כל הסימונים במסכת</button>
        </div>
      )}
      {bulk === 'mark' && (
        <MarkAllDialog name={ms.name} count={p.remaining} onClose={() => setBulk(null)}
          onConfirm={(d) => { setBulk(null); void markAllLearned(id, d); }} />
      )}
      {bulk === 'unmark' && (
        <UnmarkAllDialog name={ms.name} count={p.learned} onClose={() => setBulk(null)}
          onConfirm={() => { setBulk(null); void unmarkAll(id); }} />
      )}

      <ConfirmDialog
        open={confirmDaf !== null}
        title="ביטול סימון"
        message={<>האם אתה בטוח שברצונך לבטל את סימון הדף?<br /><span className="muted">מסכת {ms.name}, דף {confirmDaf !== null ? dafLabel(confirmDaf) : ''}</span></>}
        confirmText="כן, בטל את הסימון"
        cancelText="לא, השאר מסומן"
        danger
        onCancel={() => setConfirmDaf(null)}
        onConfirm={() => {
          if (confirmDaf !== null) void unmarkLearned(id, confirmDaf);
          setConfirmDaf(null);
        }}
      />
      {noteDaf !== null && (
        <NoteDialog
          open
          title={`הערה – ${ms.name} דף ${dafLabel(noteDaf)}`}
          initial={pages[pageKey(id, noteDaf)]?.note ?? ''}
          onClose={() => setNoteDaf(null)}
          onSave={(t) => {
            void setNote(id, noteDaf, t);
            setNoteDaf(null);
          }}
        />
      )}
    </div>
  );
}
