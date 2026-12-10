import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {portalConfig} from '../scripts/portal-config.mjs';
test('produksi hanya mode tertutup dengan proyek yang disetujui',()=>{
 const env={PPDB_MODE:'production-closed',PPDB_SUPABASE_URL:'https://tlouagpcnbqatvliwhwb.supabase.co',PPDB_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'};
 assert.equal(portalConfig(env).environment,'production-closed');
 assert.equal(portalConfig(env).privacyVersion,'ppdb-2026-12-06');
 assert.equal(portalConfig({...env,PPDB_MODE:'production-open'}).environment,'production-open');
 assert.throws(()=>portalConfig({...env,PPDB_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co'}));
 assert.throws(()=>portalConfig({...env,PPDB_SUPABASE_PUBLISHABLE_KEY:'sb_secret_test'}));
});
test('pengunci server meliputi publikasi, insert dan pengajuan; undangan confirmed exact ID',async()=>{
 const sql=await readFile('supabase/migrations/202612060001_ppdb_closed_production.sql','utf8');
 assert.match(sql,/NEW.enabled/); assert.match(sql,/TG_OP='INSERT' or NEW.status='submitted'/);
 assert.match(sql,/before insert or update on public.admission_applications/);
 assert.match(sql,/i.user_id=auth.uid\(\).*lower\(u.email\)=i.email.*u.email_confirmed_at is not null/);
 assert.match(sql,/revoke all on public.admission_service_settings from public,anon,authenticated/);
 assert.doesNotMatch(sql,/alter table public\.(user_roles|ppdb_applications)|delete from auth.users/i);
});
test('privasi produksi menyatakan kontak, retensi dan tidak mengklaim cleanup otomatis',async()=>{
 const html=await readFile('portal/privasi.html','utf8');
 assert.match(html,/jrjoehero@gmail.com/);assert.match(html,/satu tahun setelah periode/);
 assert.match(html,/bukan pekerjaan otomatis/);assert.match(html,/administrasi madrasah/);
});
