import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 60000,
  use: { baseURL: 'http://localhost:4173', channel: 'msedge', locale: 'he-IL' },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
  projects: [
    { name: 'מחשב', use: { viewport: { width: 1366, height: 860 } } },
    { name: 'טלפון', use: { ...devices['Pixel 7'], channel: 'msedge' } },
  ],
});
