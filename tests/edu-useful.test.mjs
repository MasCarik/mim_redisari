import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('Sumber eksternal jelas terpisah, tautan resmi langsung, tanpa buku tertanam',async()=>{
 const source=await readFile('edu/sumber.html','utf8'),home=await readFile('edu/index.html','utf8');
 assert.match(source,/bukan Paket ajar MIM yang telah ditelaah/);
 assert.match(source,/Akses gratis tidak otomatis/);
 assert.match(source,/permainan-pohon-besar/);assert.match(source,/loma-dan-pendekar-randai/);
 assert.doesNotMatch(source,/<iframe|<embed|\.pdf["']/i);
 assert.match(home,/href="\/edu\/sumber.html"/);
});
test('Pratinjau privat dibersihkan saat logout/load dan print hanya paket terpilih',async()=>{
 const js=await readFile('portal/edu/workspace.js','utf8'),css=await readFile('edu/edu.css','utf8');
 assert.match(js,/function clear\(\) \{\s*closePreview\(\)/);
 assert.match(js,/function load\(\) \{[\s\S]*?closePreview\(\)/);
 assert.match(js,/workspace.items.find\(row=>row.id===target\)/);
 assert.match(css,/body.printing-private main> :not\(#private-preview\)/);
 assert.match(js,/renderPayload\(document,row.payload\),renderCurriculum/);
});
test('Enrichment menggunakan operasi simpan dan tidak memuat isi privat dalam sumber',async()=>{
 const s=await readFile('scripts/edu-enrich-private.mjs','utf8');
 assert.match(s,/public.edu_save_curriculum/);assert.match(s,/row.version,1/);
 assert.match(s,/flag:'wx'/);assert.match(s,/set local role authenticated/);
 assert.doesNotMatch(s,/edu_transition|insert into public.edu_roles|update public.edu_items/i);
});
