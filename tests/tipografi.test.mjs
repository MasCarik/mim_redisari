import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

async function pagesIn(dir = '.') {
  const pages = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = dir === '.' ? entry.name : `${dir}/${entry.name}`;
    if (entry.isFile() && entry.name.endsWith('.html')) pages.push(path);
    if (entry.isDirectory() && ['edu', 'portal', 'guru'].includes(entry.name)) pages.push(...await pagesIn(path));
  }
  return pages;
}

test('seluruh halaman publik, admin, Edu dan portal memakai tipografi lokal', async () => {
  const pages = await pagesIn();
  assert.ok(pages.length >= 18, 'Cakupan seluruh rute HTML');
  for (const page of pages) {
    const html = await readFile(page, 'utf8');
    assert.match(html, /<link[^>]*href="(?:\.\.\/|\/)*assets\/tipografi\.css"/, page);
    assert.doesNotMatch(html, /<link[^>]*fonts\.(googleapis|gstatic)\.com/, page);
    assert.ok(html.indexOf('assets/tipografi.css') < html.indexOf('</head>'), page);
  }
});

test('Inter variable valid, lokal, ringan, berlisensi dengan fallback dan input terbaca', async () => {
  const data = await readFile('assets/fonts/inter-latin-wght-normal.woff2');
  assert.equal(data.subarray(0, 4).toString(), 'wOF2');
  assert.ok(data.length < 60000, 'Font aktif di bawah 60 KB');
  assert.match(await readFile('assets/fonts/inter-LICENSE.txt', 'utf8'), /SIL OPEN FONT LICENSE/i);
  const css = await readFile('assets/tipografi.css', 'utf8');
  assert.equal((css.match(/font-display: swap/g) || []).length, 1);
  assert.match(css, /font-weight: 100 900/);
  assert.match(css, /--font-body: 'Inter', 'Segoe UI', Arial, sans-serif/);
  assert.match(css, /--font-heading: var\(--font-body\)/);
  assert.doesNotMatch(css, /Plus Jakarta Sans|Space Grotesk|https?:\/\//);
  assert.match(css, /\.site-header, \.site-topline \{ font-family: var\(--font-body\) !important/);
  assert.match(css, /@media \(max-width: 650px\)/);
  assert.match(css, /input, select, textarea \{ font-size: 16px/);
});
