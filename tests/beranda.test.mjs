import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(path, 'utf8');

test('tema futuristik dimuat hanya di beranda dan aset disertakan dalam build', async () => {
  const html = await read('index.html');
  assert.match(html, /<link rel="stylesheet" href="assets\/beranda-futuristik\.css">/);
  const css = await read('assets/beranda-futuristik.css');
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /@media \(max-width: 700px\)/);
  assert.match(await read('scripts/build.mjs'), /cp\('assets', 'dist\/assets'/);
  for (const path of ['admin.html', 'portal/index.html', 'profil.html']) {
    assert.doesNotMatch(await read(path), /beranda-futuristik\.css/);
  }
});

test('beranda mempertahankan akses konten, menu, dan asisten virtual', async () => {
  const html = await read('index.html');
  assert.match(html, /class="skip-link" href="#konten-utama"/);
  assert.match(html, /<main id="konten-utama" tabindex="-1">/);
  assert.match(html, /aria-controls="mainNav"/);
  assert.match(await read('assets/navigasi.js'), /e.key==='Escape'/);
  assert.match(html, /id="hero-title"/);
  assert.match(html, /id="buKamadWidget"/);
  assert.match(html, /src="assets\/bu-kamad\.js"/);
  const widget = await read('assets/bu-kamad.js');
  assert.match(widget, /panel.hidden=true/);
  assert.match(widget, /aria-expanded/);
  assert.match(widget, /functions\/v1\/bu-kamad-ai/);
  assert.doesNotMatch(widget, /innerHTML|localStorage|sessionStorage/);
});
