import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import { loadLocal } from './lib/store';
import { requestPersistentStorage } from './lib/db';
import { initCloud } from './lib/cloud';
import './styles.css';

registerSW({ immediate: true });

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
