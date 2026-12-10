// Uji tampilan anonim saja: tidak login dan tidak mengirim data ke backend.
import assert from 'node:assert/strict';
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const cache = path.join(process.env.LOCALAPPDATA, 'npm-cache', '_npx');
let modulePath;
for (const dir of await readdir(cache)) {
  const root = path.join(cache, dir, 'node_modules', 'playwright');
  try { if (JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8')).version === '1.57.0') modulePath = path.join(root, 'index.mjs'); } catch {}
}
assert.ok(modulePath, 'Playwright 1.57.0 diperlukan');
const { chromium } = await import(pathToFileURL(modulePath).href);
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const base = process.env.TYPOGRAPHY_BASE || 'http://127.0.0.1:8787';
const routes = ['/', '/profil.html', '/fasilitas.html', '/kegiatan.html', '/galeri.html', '/inspirasi.html', '/admin.html', '/edu/', '/edu/detail.html', '/edu/referensi.html', '/edu/sumber.html', '/portal/', '/portal/ppdb.html', '/portal/panduan.html', '/portal/privasi.html', '/portal/edu/', '/portal/guru/', '/portal/guru/template.html'];
await mkdir('.vercel/screenshots', { recursive: true });
const results = [];
try {
  for (const width of [320, 390, 768, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    // External API traffic is blocked; these are UI/font checks, not live service tests.
    await context.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
    const page = await context.newPage();
    for (const route of routes) {
      const response = await page.goto(base + route);
      assert.equal(response.status(), 200, route);
      const font = await page.evaluate(async () => {
        await document.fonts.ready;
        const loaded = [...document.fonts].some(f => f.family.replaceAll("'", '').replaceAll('"', '') === 'Inter' && f.status === 'loaded');
        const selectors = ['body', 'h1', 'h2', '.site-header', '.site-topline', 'input', 'select', 'textarea', 'button', 'th', 'td'];
        const families = selectors.flatMap(s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length).map(e => ({ selector: s, family: getComputedStyle(e).fontFamily })));
        return { loaded, families, overflow: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      assert.ok(font.loaded, `${route} ${width}: actual Inter font loaded`);
      for (const item of font.families) assert.match(item.family, /^Inter(?:,|$)/, `${route} ${width} ${item.selector}`);
      assert.equal(font.overflow, false, `${route} ${width}: horizontal overflow`);
      if ([390, 1440].includes(width) && ['/', '/portal/', '/portal/guru/', '/admin.html'].includes(route)) await page.screenshot({ path: `.vercel/screenshots/tipografi-${route.replaceAll('/', '-').replaceAll('.', '-') || 'home'}-${width}.png`, fullPage: true });
      results.push({ route, width, loaded: true, overflow: false });
    }
    await context.close();
  }
} finally { await browser.close(); }
await writeFile('.vercel/tipografi-browser-proof.json', JSON.stringify({ base, verifiedAt: new Date().toISOString(), authenticated: false, backendTraffic: false, results }, null, 2));
console.log(`PASS ${results.length} pemeriksaan Chromium: Inter termuat, font konsisten, tanpa overflow; UI anonim saja.`);
