// יצירת סמלי האפליקציה (PNG) מתוך favicon.svg
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url));
import { fileURLToPath } from 'node:url';
const out = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));
await sharp(svg).resize(192, 192).png().toFile(out('icon-192.png'));
await sharp(svg).resize(512, 512).png().toFile(out('icon-512.png'));
await sharp(svg).resize(180, 180).png().toFile(out('apple-touch-icon.png'));
// גרסה "maskable" – רקע מלא עם שוליים בטוחים
const inner = await sharp(svg).resize(400, 400).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#0f1f3d' } })
  .composite([{ input: inner, top: 56, left: 56 }]).png().toFile(out('icon-512-maskable.png'));
console.log('icons ok');
