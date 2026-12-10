// Renders the 1200x630 link preview image (og:image / twitter:image) at src/assets/og/jobchit-og.png
// from the brand assets: the app icon, the Public Sans fonts and the site colors. Re-run after a brand change:
//   node scripts/og-image.mjs
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, statSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const out = new URL('src/assets/og/jobchit-og.png', root);
const font = (weight) => readFileSync(new URL(`src/assets/fonts/public-sans-latin-${weight}-normal.woff2`, root)).toString('base64');
const icon = readFileSync(new URL('src/assets/app-icon.svg', root), 'utf8');
// The ticket-stub mark from src/_includes/logo.njk, drawn as a signature line on the form card.
const sig = 'M9 19.5c1.3-4.6 3.4-6.6 4.6-4.8 1 1.6-.9 4.6.8 4.6 1.9 0 3-5.2 4.6-4.6 1.3.5-.3 3.6 1.3 3.6 1 0 2-.7 3.2-1.3';

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${[400, 600, 700, 800].map((w) => `@font-face { font-family: "Public Sans"; font-weight: ${w}; src: url(data:font/woff2;base64,${font(w)}) format("woff2"); }`).join('\n')}
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body { background: #f9fafb; color: #111827; font-family: "Public Sans", sans-serif; -webkit-font-smoothing: antialiased; position: relative; }
.bar { position: absolute; left: 0; right: 0; bottom: 0; height: 14px; background: #f5c400; }
.left { position: absolute; left: 72px; top: 64px; width: 640px; }
.brand { display: flex; align-items: center; gap: 20px; font: 700 48px/1 "Public Sans"; letter-spacing: -0.02em; }
.brand svg { width: 84px; height: 84px; }
h1 { margin-top: 60px; font: 800 60px/1.08 "Public Sans"; letter-spacing: -0.025em; }
p { margin-top: 30px; font: 400 28px/1.35 "Public Sans"; color: #4b5563; }
p b { font-weight: 600; color: #111827; }
.card { position: absolute; right: 64px; top: 86px; width: 380px; background: #fff; border: 1px solid #e5e7eb; border-radius: 14px;
  box-shadow: 0 24px 48px -12px rgba(17,24,39,.18), 0 2px 6px rgba(17,24,39,.05); transform: rotate(2.5deg); overflow: hidden; }
.card__band { padding: 22px 24px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
.card__no { font: 700 24px/1 "Public Sans"; }
.badge { font: 600 15px/1 "Public Sans"; padding: 8px 12px; border-radius: 999px; background: #ecfdf3; color: #15803d; }
.row { display: flex; justify-content: space-between; padding: 16px 24px; border-bottom: 1px solid #e5e7eb; font: 400 19px/1.3 "Public Sans"; color: #4b5563; }
.row b { font-weight: 600; color: #111827; }
.total { display: flex; justify-content: space-between; padding: 18px 24px; font: 700 22px/1 "Public Sans"; background: #f9fafb; border-bottom: 1px solid #e5e7eb; }
.sign { padding: 16px 24px 20px; }
.sign svg { width: 120px; height: 64px; display: block; }
.sign div { border-top: 1px solid #8a919c; padding-top: 8px; font: 600 13px/1 "Public Sans"; letter-spacing: .04em; text-transform: uppercase; color: #6b7280; }
</style></head><body>
<div class="left">
  <div class="brand">${icon.replace('<svg ', '<svg aria-hidden="true" ')}Jobchit</div>
  <h1>Free change order and estimate forms for contractors</h1>
  <p>Print or PDF, no account.<br><b>Jobchit app: waitlist open.</b></p>
</div>
<div class="card" aria-hidden="true">
  <div class="card__band"><span class="card__no">Change order #3</span><span class="badge">Signed</span></div>
  <div class="row"><span>Add outlet, kitchen island</span><b>$240</b></div>
  <div class="row"><span>Swap to 20 A circuit</span><b>$180</b></div>
  <div class="row"><span>Patch and paint wall</span><b>$95</b></div>
  <div class="total"><span>New total</span><span>$8,915</span></div>
  <div class="sign"><svg viewBox="7 12 20 10"><path d="${sig}" fill="none" stroke="#111827" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><div>Customer signature</div></div>
</div>
<div class="bar"></div>
</body></html>`;

mkdirSync(new URL('.', out), { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const missing = await page.evaluate(() => [...document.fonts].filter((f) => f.status !== 'loaded').map((f) => f.weight));
  if (missing.length) throw new Error(`Public Sans weights not loaded: ${missing.join(', ')}`);
  await page.screenshot({ path: out.pathname, type: 'png', clip: { x: 0, y: 0, width: 1200, height: 630 } });
} finally {
  await browser.close();
}
console.log(`${out.pathname} (${statSync(out).size} bytes)`);
