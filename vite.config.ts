import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// base: הנתיב שבו האפליקציה מפורסמת ב-GitHub Pages
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  // מספר גרסה: תאריך ושעת הבנייה
  define: { __APP_VERSION__: JSON.stringify(new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Jerusalem' }).slice(0, 16)) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'הש"ס שלי',
        short_name: 'הש"ס שלי',
        description: 'מעקב אישי אחר לימוד הש"ס הבבלי',
        lang: 'he',
        dir: 'rtl',
        theme_color: '#0f1f3d',
        background_color: '#0f1f3d',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
    }),
  ],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
