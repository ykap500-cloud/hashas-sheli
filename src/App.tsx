import { useEffect, useState } from 'react';
import { MASECHET_BY_ID } from './data/shas';
import { useAppState, dismissCelebration } from './lib/store';
import { masechetProgress } from './lib/stats';
import { fullDate } from './lib/hebrew';
import { Modal } from './components/ui';
import { Dashboard } from './screens/Dashboard';
import { MasechtotScreen } from './screens/Masechtot';
import { MasechetScreen } from './screens/Masechet';
import { HistoryScreen } from './screens/History';
import { SettingsScreen } from './screens/Settings';

function useHashRoute() {
  const get = () => window.location.hash.replace(/^#/, '') || '/';
  const [route, setRoute] = useState(get);
  useEffect(() => {
    const on = () => {
      setRoute(get());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

const NAV = [
  { href: '#/', match: (r: string) => r === '/', label: 'לוח בקרה', icon: 'M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10' },
  { href: '#/masechtot', match: (r: string) => r.startsWith('/masechtot') || r.startsWith('/m/'), label: 'מסכתות', icon: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5zm0 14a2 2 0 012-2h13' },
  { href: '#/history', match: (r: string) => r.startsWith('/history'), label: 'היסטוריה', icon: 'M12 7v5l3 3M21 12a9 9 0 11-9-9 9 9 0 019 9z' },
  { href: '#/settings', match: (r: string) => r.startsWith('/settings'), label: 'יעדים והגדרות', icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zm7.4-3a7.4 7.4 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 00-2-1.2L14.5 3h-5l-.4 2.6a7.6 7.6 0 00-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 000 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 002 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 002-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z' },
];

function SyncBadge() {
  const { cloudAvailable, user, sync } = useAppState();
  if (!cloudAvailable) return null;
  const text = !user ? 'לא מחובר לענן' : sync === 'synced' ? 'מסונכרן' : sync === 'connecting' ? 'מסנכרן…' : sync === 'offline' ? 'לא מקוון – יסונכרן בהמשך' : 'שגיאת סנכרון';
  const cls = !user ? 'warn' : sync === 'synced' ? 'ok' : sync === 'error' ? 'err' : 'pending';
  return <a href="#/settings" className={`sync-badge ${cls}`}><span className="dot" />{text}</a>;
}

function Celebration() {
  const { celebrate, pages } = useAppState();
  const ms = celebrate ? MASECHET_BY_ID[celebrate] : null;
  const p = ms ? masechetProgress(pages, ms) : null;
  return (
    <Modal open={!!ms} onClose={dismissCelebration} label="מזל טוב">
      <div className="celebrate">
        <div className="celebrate-crown">✦</div>
        <h2>מזל טוב!</h2>
        <p className="celebrate-main">סיימת את מסכת {ms?.name}</p>
        {p?.completedAt && <p className="muted">תאריך סיום: {fullDate(p.completedAt)}</p>}
        <p className="hadran">הדרן עלך מסכת {ms?.name} והדרך עלן</p>
        <button className="btn btn-gold" data-autofocus onClick={dismissCelebration}>אמן, תודה</button>
      </div>
    </Modal>
  );
}

export default function App() {
  const route = useHashRoute();
  const { loaded } = useAppState();

  let screen;
  const mMatch = route.match(/^\/m\/([\w-]+)/);
  if (!loaded) screen = <div className="loading">טוען…</div>;
  else if (mMatch && MASECHET_BY_ID[mMatch[1]]) screen = <MasechetScreen id={mMatch[1]} />;
  else if (route.startsWith('/masechtot')) screen = <MasechtotScreen />;
  else if (route.startsWith('/history')) screen = <HistoryScreen />;
  else if (route.startsWith('/settings')) screen = <SettingsScreen />;
  else screen = <Dashboard />;

  return (
    <div className="app">
      <header className="topbar">
        <a href="#/" className="brand">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={34} height={34} />
          <span>הש״ס שלי</span>
        </a>
        <nav className="topnav">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className={n.match(route) ? 'active' : ''}>{n.label}</a>
          ))}
        </nav>
        <SyncBadge />
      </header>
      <main className="content">{screen}</main>
      <nav className="bottomnav">
        {NAV.map((n) => (
          <a key={n.href} href={n.href} className={n.match(route) ? 'active' : ''}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={n.icon} /></svg>
            <span>{n.label}</span>
          </a>
        ))}
      </nav>
      <Celebration />
    </div>
  );
}
