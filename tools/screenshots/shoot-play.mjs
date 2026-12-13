/**
 * Google Play store graphics, from the same local production build as shoot.mjs.
 *
 *   1. npm run build            (in the app root)
 *   2. serve dist on :4173      (the "uroapp-build" launch config)
 *   3. node shoot-play.mjs      (here)
 *
 * Writes to store/screenshots/play/ (git-ignored):
 *   raw/NN-name.png             the bare app screen
 *   phone/NN-name.png           1080 × 1920, captioned (Play: 9:16, 2 to 8 per listing)
 *   feature-graphic.png         1024 × 500, no alpha
 *   icon-512.png                512 × 512
 * No patient data: only reference screens and a seeded rehearsal history.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const BASE = process.env.SHOT_URL ?? 'http://localhost:4173/';
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const OUT = here('../../store/screenshots/play/');
for (const d of ['raw', 'phone']) mkdirSync(`${OUT}${d}`, { recursive: true });

const NOW = new Date('2026-12-14T08:30:00+03:00').getTime();
const attempt = (procedureId, daysAgo, correct, total) => ({
  id: `${procedureId}-${daysAgo}`, procedureId, mode: 'order',
  at: new Date(NOW - daysAgo * 86_400_000).toISOString(), correct, total,
});
const SEED = {
  'CapacitorStorage.uroapp.disclaimer.v2': JSON.stringify(new Date(NOW).toISOString()),
  'CapacitorStorage.uroapp.tools.v1': JSON.stringify({
    favourites: ['capra', 'renal', 'ipss'], recents: ['psa', 'eortc', 'stone-passage'],
  }),
  'CapacitorStorage.uroapp.rehearsal.v1': JSON.stringify([
    attempt('pcnl', 19, 8, 10), attempt('turp', 16, 9, 10), attempt('turbt', 2, 10, 10),
  ]),
};

const wait = (page, ms = 450) => page.waitForTimeout(ms);
const nav = async (page, label) => { await page.locator('nav button', { hasText: label }).first().click(); await wait(page); };
const tap = async (page, text) => { await page.locator('main button', { hasText: text }).first().click(); await wait(page); };
/** Put the first leaf element starting with `text` just under the pinned bars. */
const scrollToText = async (page, text, offset = 16) => {
  await page.evaluate(([t, off]) => {
    const el = [...document.querySelectorAll('main h2, main h3, main div, main span, main label, main p')].find(
      (e) => e.childElementCount === 0 && e.textContent?.trim().toLowerCase().startsWith(t.toLowerCase()));
    if (!el) throw new Error(`not on screen: ${t}`);
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 72 - off);
  }, [text, offset]);
  await wait(page);
};

export const SHOTS = [
  ['01-home', 'The tools you reach for on shift', async () => {}],
  ['02-calculator', 'Scores linked to their source', async (p) => {
    await nav(p, 'Clinical'); await tap(p, 'Calculators'); await tap(p, 'UCSF-CAPRA');
    await tap(p, '≥ 50'); await p.locator('main select').first().selectOption('1');
    await tap(p, '4/5 secondary'); await tap(p, 'T1 / T2'); await tap(p, '< 34%');
    await scrollToText(p, 'Age at diagnosis', 4);
  }],
  ['03-oncall', 'Six emergencies, step by step', async (p) => {
    await nav(p, 'Residency'); await tap(p, 'On-call'); await p.evaluate(() => window.scrollTo(0, 0));
  }],
  ['04-procedure', 'Danger zones, and the bail-out', async (p) => {
    await nav(p, 'Residency'); await tap(p, 'OR'); await tap(p, 'Steps');
    await p.locator('main select').first().selectOption('pcnl'); await wait(p);
    await scrollToText(p, 'Danger zones & bail-outs');
  }],
  ['05-instruments', 'Instruments you can turn in 3D', async (p) => {
    await nav(p, 'Clinical'); await tap(p, 'Instruments');
    // The bridge card carries the fully assembled cystoscope.
    await p.locator('main button', { hasText: 'View in 3D' }).nth(2).click(); await wait(p, 3500);
  }],
  ['06-guidelines', 'AUA and EAU, summarised and linked', async (p) => {
    await nav(p, 'Academic'); await tap(p, 'Guidelines'); await wait(p);
  }],
  ['07-pediatrics', 'Pediatric urology in one place', async (p) => {
    await nav(p, 'Clinical'); await tap(p, 'Pediatrics'); await wait(p);
  }],
  ['08-consent', 'Surgical consent in English and Arabic', async (p) => {
    await nav(p, 'Residency'); await tap(p, 'OR'); await tap(p, 'Consent');
    // Past the optional case details, to the bilingual form itself.
    await p.evaluate(() => {
      const el = document.querySelector('main [dir="rtl"]');
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 160);
    });
    await wait(p);
  }],
  // Not a store image: checks of the About screen in both themes.
  ['x-about', null, async (p) => { await nav(p, 'More'); await tap(p, 'About UroApp'); await wait(p); }],
];

const GEIST = `@font-face{font-family:Geist;font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(here('../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2')).toString('base64')})}`;

async function brandGraphics(browser) {
  const svg = readFileSync(here('./brand/icon.svg'), 'utf8');
  // Through a canvas, because Play asks for a 32-bit PNG and a page capture is 24-bit.
  const icon = await browser.newPage();
  const png = await icon.evaluate(async (src) => {
    const img = new Image();
    img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(src)))}`;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: 512, height: 512 });
    c.getContext('2d').drawImage(img, 0, 0, 512, 512);
    return c.toDataURL('image/png').split(',')[1];
  }, svg);
  writeFileSync(`${OUT}icon-512.png`, Buffer.from(png, 'base64'));
  const shot = (n) => `data:image/png;base64,${readFileSync(`${OUT}raw/${n}.png`).toString('base64')}`;
  const g = await browser.newPage({ viewport: { width: 1024, height: 500 } });
  // Key text stays off the edges, which Play crops in some layouts. No logo: Play shows the icon beside it.
  await g.setContent(`<style>${GEIST}
    body{margin:0;width:1024px;height:500px;overflow:hidden;position:relative;background:#6A5ADF;font-family:Geist,sans-serif;color:#fff}
    i{position:absolute;border-radius:50%;background:#fff;opacity:.08}
    h1{position:absolute;left:96px;top:150px;width:440px;margin:0;font-size:56px;line-height:1.08;font-weight:600;letter-spacing:-.025em}
    p{position:absolute;left:96px;top:296px;width:400px;margin:0;font-size:24px;line-height:1.4;color:#ECE9FF}
    img{position:absolute;width:232px;border-radius:20px}
  </style><i style="width:560px;height:560px;right:-120px;top:-240px"></i><i style="width:300px;height:300px;left:-90px;bottom:-150px"></i>
  <h1>Urology, with its sources</h1><p>Calculators, guidelines and on-call steps that work offline</p>
  <img src="${shot('02-calculator')}" style="left:560px;top:56px"><img src="${shot('03-oncall')}" style="left:756px;top:104px">`);
  await g.evaluate(() => Promise.all([...[...document.images].map((i) => i.decode()), document.fonts.ready]));
  await g.screenshot({ path: `${OUT}feature-graphic.png` });
}

const only = process.argv[2];
const browser = await chromium.launch({ channel: process.env.SHOT_CHANNEL ?? 'msedge', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  for (const [name, caption, prepare] of SHOTS) {
    if (only && !name.includes(only)) continue;
    // 432 × 768 at 2.5 = 1080 × 1920.
    const ctx = await browser.newContext({
      viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true,
      colorScheme: 'dark', timezoneId: 'Asia/Riyadh', locale: 'en-GB',
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
    });
    const page = await ctx.newPage();
    await page.clock.install({ time: NOW });
    await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'no-preference' }] });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await wait(page, 600);
    try { await prepare(page); } catch (e) { console.log(`!! ${name}: ${e.message.split('\n')[0]}`); }
    await wait(page, 500);
    const raw = `${OUT}raw/${name}.png`;
    await page.screenshot({ path: raw });
    if (errors.length) console.log(`!! ${name} page errors: ${errors.join(' | ')}`);
    if (caption) {
      const card = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
      await card.setContent(`<style>${GEIST}
        body{margin:0;width:1080px;height:1920px;background:#DAD5FB;display:flex;flex-direction:column;align-items:center;font-family:Geist,"Segoe UI",sans-serif}
        h1{margin:0;height:290px;display:flex;align-items:center;justify-content:center;text-align:center;color:#1B1644;font-weight:600;font-size:64px;line-height:1.15;letter-spacing:-.02em;width:900px;text-wrap:balance}
        img{width:886px;height:1575px;border-radius:44px;display:block}
      </style><h1>${caption}</h1><img src="data:image/png;base64,${readFileSync(raw).toString('base64')}">`);
      await card.evaluate(() => Promise.all([document.images[0].decode(), document.fonts.ready]));
      await card.screenshot({ path: `${OUT}phone/${name}.png` });
      await card.close();
    }
    console.log(name);
    await ctx.close();
  }
  if (!only || only === 'brand') await brandGraphics(browser);
} finally {
  await browser.close();
}
