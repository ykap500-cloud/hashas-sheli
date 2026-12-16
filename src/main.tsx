import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { loadLocal } from './lib/store';
import { requestPersistentStorage } from './lib/db';
import { initCloud } from './lib/cloud';
import './styles.css';
import { MAIN_URL } from './firebase-config';

// הכתובת ב-GitHub Pages מעבירה לכתובת הראשית, כדי שכל הנתונים יהיו במקום אחד
if (location.hostname.endsWith('github.io')) location.replace(MAIN_URL + location.hash);

// עדכון אוטומטי: בודקים גרסה חדשה בכל פתיחה של האפליקציה ופעם בשעה
registerSW({
  immediate: true,
  onRegisteredSW(_url, reg) {
    if (!reg) return;
    setInterval(() => void reg.update(), 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void reg.update();
    });
  },
});

void (async () => {
  await loadLocal();
  void requestPersistentStorage();
  void initCloud();
})();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
