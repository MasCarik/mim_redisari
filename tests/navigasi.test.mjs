import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pages,headerFor,topline,syncNavigation} from '../scripts/sync-navigation.mjs';
test('tujuh halaman menggunakan header kanonis, topstrip dan satu tab aktif',async()=>{
 for(const [file] of pages){
  const html=await readFile(file,'utf8');
  assert.ok(html.includes(headerFor(file)),file);
  assert.ok(html.includes(topline),file);
  const header=headerFor(file);
  assert.equal((header.match(/aria-current="page"/g)||[]).length,1);
  assert.equal((header.match(/<nav[\s\S]*?<\/nav>/)[0].match(/<a /g)||[]).length,7);
  assert.match(html,/assets\/navigasi.css/);
  assert.ok(html.indexOf('assets/navigasi.css')>html.indexOf('assets/tipografi.css'));
  assert.doesNotMatch(header,/admin.html/);
  if(!file.includes('/'))assert.match(html,/<a href="admin.html">Pengelola Website<\/a>/);
 }
});
test('sinkronisasi idempoten dan tidak memodifikasi shell khusus',async()=>{
 const files=[...pages.map(([p])=>p),'portal/ppdb.html','portal/panduan.html','portal/privasi.html','edu/index.html','edu/detail.html','edu/sumber.html','edu/referensi.html','portal/edu/index.html','admin.html'];
 const before=await Promise.all(files.map(p=>readFile(p,'utf8')));
 await syncNavigation();
 assert.deepEqual(await Promise.all(files.map(p=>readFile(p,'utf8'))),before);
});
test('header scoped, reduced motion dan satu pengendali menu termasuk Beranda',async()=>{
 const css=await readFile('assets/navigasi.css','utf8');
 assert.match(css,/header\.site-header/);assert.match(css,/\.site-header #mainNav\.site-main-nav/);
 assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/scroll-padding-top:108px/);
 const js=await readFile('assets/navigasi.js','utf8');assert.match(js,/Escape/);assert.match(js,/button.focus\(\)/);
 assert.doesNotMatch(js,/sitePage==='index.html'/);
 assert.doesNotMatch(await readFile('index.html','utf8'),/menuBtn.addEventListener/);
});
