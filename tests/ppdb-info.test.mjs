import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = file => readFile(file, 'utf8');

test('simulasi PPDB menjelaskan seluruh status tanpa penyimpanan atau jaringan', async () => {
  const code = await read('portal/ppdb-info.js');
  assert.doesNotMatch(code, /localStorage|sessionStorage|fetch\(|\.rpc\(|\.innerHTML/);
  const elements = new Map();
  let change;
  const select = { value: 'draft', addEventListener(event, callback) { assert.equal(event, 'change'); change = callback; } };
  const document = { querySelector(selector) {
    if (selector === '#demo-status') return select;
    if (!elements.has(selector)) elements.set(selector, { textContent: '' });
    return elements.get(selector);
  } };
  vm.runInNewContext(code, { document });
  for (const [status, label] of Object.entries({ draft: 'Draft', submitted: 'Diajukan', verification: 'Dalam verifikasi', revision: 'Perlu perbaikan', accepted: 'Diterima', waitlist: 'Cadangan', rejected: 'Ditolak' })) {
    select.value = status;
    change();
    assert.equal(elements.get('#demo-title').textContent, label);
    assert.ok(elements.get('#demo-description').textContent.length > 30);
    assert.ok(elements.get('#demo-next').textContent.length > 20);
  }
  select.value = '<script>';
  change();
  assert.equal(elements.get('#demo-title').textContent, 'Draft');
});

test('pusat informasi menyatakan batas pengujian dan menyediakan panduan yang dapat diakses', async () => {
  const html = await read('portal/panduan.html');
  assert.match(html, /src="ppdb-info.js" defer/);
  assert.match(html, /href="ppdb-info.css"/);
  assert.match(html, /id="panduan"/);
  assert.match(html, /for="demo-status"/);
  assert.match(html, /role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(html, /bukan persyaratan resmi penerimaan/);
  assert.match(html, /tidak menyimpan pendaftaran/);
  assert.match(html, /<details><summary>/);
});
