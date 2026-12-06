import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const pages=['index.html','profil.html','fasilitas.html','kegiatan.html','galeri.html','inspirasi.html'];
test('semua halaman memiliki menu publik lengkap, tujuan konsisten dan satu halaman aktif',async()=>{
 for(const file of pages){
  const html=await readFile(file,'utf8');const header=html.match(/<header\b[^>]*>[\s\S]*?<\/header>/)[0];
  const hrefs=[...header.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/g)][0][1];
  assert.deepEqual([...hrefs.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),[...pages,'portal/']);
  assert.equal((header.match(/aria-current="page"/g)||[]).length,1);
  assert.ok(header.includes(`href="${file}" class="active" aria-current="page"`));
  assert.doesNotMatch(header,/href="admin.html"|Portal Pengelola/);
  assert.match(html,/<a href="admin.html">Pengelola Website<\/a>/);
  assert.match(html,/assets\/navigasi.css/);assert.match(header,/aria-controls="mainNav"/);
 }
});
