import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('antrean dapat memuat halaman berikutnya dengan urutan deterministik',async () => {
 const js=await readFile('portal/app.js','utf8');
 assert.match(js,/\.range\(offset, offset \+ pageSize\)/);
 assert.match(js,/order\('id'\)/);
 assert.match(js,/rows\.data\.length > pageSize/);
 assert.match(js,/else query = query\.neq\('status','draft'\)/);
 assert.doesNotMatch(js,/\.limit\(100\)/);
});
test('petugas mendapat detail aman, formulir wali disembunyikan, koreksi memakai dialog',async () => {
 const js=await readFile('portal/app.js','utf8'); const html=await readFile('portal/ppdb.html','utf8');
 assert.match(js,/application-card'\)\.hidden = !registrationOpen \|\| !!role \|\| recovery/);
 for(const field of ['phone','address','birth_date','previous_school']) assert.ok(js.includes('esc(a.'+field));
 assert.doesNotMatch(js,/\bprompt\(/);
 assert.match(html,/id="revision-dialog"/); assert.match(html,/id="load-more"/);
 assert.match(js,/await transition\(pendingRevision,'revision',note\)/);
});
test('periode admin dibatasi, konflik dideteksi, pemulihan menutup dashboard',async () => {
 const js=await readFile('portal/app.js','utf8');
 const html=await readFile('portal/ppdb.html','utf8');
 assert.match(js,/role !== 'admin'/);
 assert.ok(js.includes(".eq('enabled',editingPeriod.enabled)"));
 assert.match(html,/name="enabled" type="checkbox"/);
 assert.ok(js.includes("db.auth.signOut({scope:'local'})"));
 assert.ok(js.includes('if (logoutError)'));
 assert.ok(js.indexOf('recoveryComplete = true') > js.indexOf('if (result.error) throw result.error',js.indexOf("$('#recovery-form').onsubmit")));
 assert.ok(js.includes("if (recovery) { $('#recovery').hidden = false; $('#period-admin').hidden = true; return; }"));
});
