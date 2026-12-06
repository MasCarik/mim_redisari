import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const pages = ['index.html', 'profil.html', 'fasilitas.html', 'kegiatan.html', 'galeri.html', 'inspirasi.html', 'admin.html', 'portal/index.html', 'portal/privasi.html'];

test('seluruh halaman memakai tipografi lokal tanpa Google Fonts', async () => {
  for (const page of pages) {
    const html = await readFile(page, 'utf8');
    const prefix = page.startsWith('portal/') ? '../' : '';
    assert.ok(html.includes(`href="${prefix}assets/tipografi.css"`), page);
    assert.doesNotMatch(html, /<link[^>]*fonts\.(googleapis|gstatic)\.com/);
    assert.ok(html.indexOf('assets/tipografi.css') < html.indexOf('</head>'));
  }
});

test('font WOFF2 valid, ringan, berlisensi dan menyediakan fallback layar kecil', async () => {
  let size = 0;
  for (const font of ['plus-jakarta-sans', 'space-grotesk']) {
    const data = await readFile(`assets/fonts/${font}-latin-wght-normal.woff2`);
    assert.equal(data.subarray(0, 4).toString(), 'wOF2');
    size += data.length;
    assert.match(await readFile(`assets/fonts/${font}-LICENSE.txt`, 'utf8'), /SIL OPEN FONT LICENSE/i);
  }
  assert.ok(size < 60000, 'Total font di bawah 60 KB');
  const css = await readFile('assets/tipografi.css', 'utf8');
  assert.equal((css.match(/font-display: swap/g) || []).length, 2);
  assert.match(css, /@media \(max-width: 650px\)/);
  assert.match(css, /input, select, textarea \{ font-size: 16px/);
  assert.match(css, /'Segoe UI', Arial, sans-serif/);
});
