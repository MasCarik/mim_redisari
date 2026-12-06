import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {references} from '../edu/references.js';
const source=await readFile('edu/sumber.html','utf8');
const section=id=>source.split('<section id="'+id+'"')[1]?.split('</section>')[0];
test('Hierarki MI: pedoman Kemenag, buku MI, baru pendukung lintas kementerian',()=>{
 const ids=['pedoman','mi','pendukung']; let previous=-1;
 for(const id of ids){const position=source.indexOf('<section id="'+id+'"');assert.ok(position>previous);previous=position;assert.match(source,new RegExp('href="#'+id+'"'));}
 assert.match(section('pedoman'),/Kementerian Agama/);assert.doesNotMatch(section('pedoman'),/budi\.kemendikdasmen/);
 assert.match(section('mi'),/KSKK Madrasah/);assert.match(section('mi'),/portal untuk menelusuri/);
 assert.match(section('pendukung'),/SIBI\/BUDI bukan dasar kurikulum MI\/KBC/);
 assert.match(section('pendukung'),/PAI SD tidak menggantikan Al-Quran Hadis, Akidah Akhlak, Fikih, SKI atau Bahasa Arab MI/);
});
test('Provenance buku lama dan pendukung tidak menjadi pengesahan kurikulum',()=>{
 assert.match(section('mi'),/Umi Kholila/);assert.match(section('mi'),/2020/);assert.match(section('mi'),/KMA 183\/2019/);
 assert.match(section('mi'),/Bukan buku KBC terkini/);assert.match(section('mi'),/perlu adaptasi/);
 assert.equal((section('pendukung').match(/Tahun\/edisi belum diverifikasi/g)||[]).length,2);
 assert.match(source,/bukan pengesahan untuk MI\/KBC/);assert.match(source,/Akses gratis tidak otomatis/);
 assert.doesNotMatch(source,/<iframe|<embed|download=/i);
 assert.match(source,/halaman login juga bukan akses buku/);
});
test('Regulasi perubahan, pedoman KBC primer dan batas CP/KOM dipertahankan',async()=>{
 assert.equal(references.find(r=>r.id==='kma1503').amends,'kma450');
 const kbc=references.find(r=>r.id==='kbc-pedoman');assert.ok(kbc.url.startsWith('https://jdih.kemenag.go.id/'));assert.match(kbc.evidence,/31 Maret 2026/);assert.match(kbc.number,/tidak konsisten/);
 assert.match(source,/bukan pengganti mata pelajaran atau CP/);assert.match(source,/Tidak disimpulkan bahwa P5RA resmi berganti nama/);
 const home=await readFile('edu/index.html','utf8'),workspace=await readFile('portal/edu/workspace.js','utf8');
 assert.match(home,/A · Pedoman madrasah dan KBC Kemenag; B · buku MI/);
 assert.match(workspace,/Draft berbantuan AI tetap privat; keselarasan CP\/KOM belum diverifikasi/);
});
