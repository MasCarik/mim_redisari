import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {portalConfig} from '../scripts/portal-config.mjs';

test('mode produksi terbuka tetap mengunci proyek dan jenis key',()=>{
  const env={PPDB_MODE:'production-open',PPDB_SUPABASE_URL:'https://tlouagpcnbqatvliwhwb.supabase.co',PPDB_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'};
  assert.equal(portalConfig(env).environment,'production-open');
  assert.equal(portalConfig(env).privacyVersion,'ppdb-2026-12-06');
  assert.throws(()=>portalConfig({...env,PPDB_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co'}));
  assert.throws(()=>portalConfig({...env,PPDB_SUPABASE_PUBLISHABLE_KEY:'sb_secret_test'}));
});

test('migrasi sepanjang tahun mempertahankan RPC dan pengaman akses',async()=>{
  const sql=await readFile('supabase/migrations/202612100001_ppdb_year_round.sql','utf8');
  assert.match(sql,/alter column closes_at drop not null/);
  assert.match(sql,/closes_at is null or now\(\) <= closes_at/);
  assert.match(sql,/admission_save\(uuid,uuid,jsonb,integer\)/);
  assert.match(sql,/admission_transition\(uuid,text,text,integer\)/);
  assert.match(sql,/registration_enabled = true/);
  assert.match(sql,/now\(\), null, true/);
  assert.doesNotMatch(sql,/disable row level security|delete from|update auth\.|grant .* on public.admission_applications/i);
});

test('portal menggunakan status server dan mendukung periode tanpa penutupan',async()=>{
  const js=await readFile('portal/app.js','utf8');
  assert.match(js,/rpc\('admission_registration_open'\)/);
  assert.match(js,/service.data === true/);
  assert.match(js,/!p.closes_at/);
  assert.match(js,/query.is\('closes_at',null\)/);
  for(const file of ['portal/index.html','portal/ppdb.html','portal/panduan.html']){
    const html=await readFile(file,'utf8');
    assert.match(html,/sepanjang tahun/);
    assert.doesNotMatch(html,/Pendaftaran belum dibuka/);
  }
});
