import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = await readFile('portal/ppdb-data.js','utf8');
const context = vm.createContext({});
vm.runInContext(source, context);
const helpers = context.MIM_PPDB_DATA;
const today = new Date(2026,11,6);
const valid = { applicant_name:'  Siswa Uji  ',parent_name:'Wali Uji',address:'Alamat sintetis',previous_school:'',phone:'+628123456789',birth_date:'2020-02-29',consent:true };

test('validasi menormalkan isian dan hanya meneruskan field publik yang diizinkan', () => {
  const result = helpers.validate({...valid, owner_id:'injected',status:'accepted'},today);
  assert.equal(Object.keys(result.errors).length,0);
  assert.equal(result.data.applicant_name,'Siswa Uji');
  assert.equal(result.data.privacy_version,'staging-1');
  assert.equal(result.data.owner_id,undefined);
  assert.equal(result.data.status,undefined);
});

test('validasi menolak spasi kosong, tanggal salah, masa depan, telepon dan consent', () => {
  for (const birth_date of ['2025-02-29','2020-02-30','1999-12-31','2026-12-07','invalid','']) {
    assert.ok(helpers.validate({...valid,birth_date},today).errors.birth_date,birth_date);
  }
  for (const [field,value] of [['applicant_name','  '],['parent_name','a'],['address','    '],['phone','0812-345-678'],['consent','true'],['previous_school','x'.repeat(161)]]) {
    assert.ok(helpers.validate({...valid,[field]:value},today).errors[field],field);
  }
  assert.equal(Object.keys(helpers.validate({...valid,birth_date:'2026-12-06'},today).errors).length,0);
});

test('pencarian dan status digabung; ringkasan menghitung data yang dimuat saja', () => {
  const rows = [{applicant_name:'Siswa A',registration_number:'MIM-123',status:'submitted'},{applicant_name:'Siswa B',status:'draft'},{applicant_name:'Siswa A',status:'accepted'}];
  assert.equal(helpers.filter(rows,' siswa a ','submitted').length,1);
  assert.equal(helpers.filter(rows,'mim-123','').length,1);
  assert.equal(helpers.filter(rows,'','revision').length,0);
  assert.equal(helpers.summary(rows).submitted,1);
  assert.equal(helpers.summary(rows).revision,0);
  assert.equal(rows.length,3);
  assert.doesNotMatch(source,/localStorage|sessionStorage|fetch\(|innerHTML/);
});

test('helper dimuat sebelum aplikasi dan filter memiliki label serta batas ringkasan', async () => {
  const html = await readFile('portal/index.html','utf8');
  assert.ok(html.indexOf('src="ppdb-data.js"') < html.indexOf('src="app.js"'));
  assert.match(html,/id="status-filter" aria-controls="applications"/);
  const app = await readFile('portal/app.js','utf8');
  assert.match(app,/bukan total penerimaan madrasah/);
  assert.ok(app.indexOf('helpers.validate(payload)') < app.indexOf("db.rpc('admission_save'"));
});
