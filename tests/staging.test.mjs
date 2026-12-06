import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const read = path => readFile(path,'utf8');

test('Vercel hanya menerbitkan hasil build dan mempertahankan header keamanan', async () => {
  const cfg = JSON.parse(await read('vercel.json'));
  assert.equal(cfg.framework, null);
  assert.equal(cfg.outputDirectory, 'dist');
  assert.equal(cfg.buildCommand, 'npm run check');
  assert.equal(cfg.cleanUrls, false);
  assert.equal(cfg.rewrites, undefined);
  const global = cfg.headers.find(rule => rule.source === '/(.*)').headers;
  assert.ok(global.some(header => header.key === 'X-Content-Type-Options' && header.value === 'nosniff'));
  assert.ok(global.some(header => header.key === 'Content-Security-Policy' && header.value.includes("frame-ancestors 'none'")));
  const portal = cfg.headers.find(rule => rule.source === '/portal/:path*').headers;
  assert.ok(portal.some(header => header.key === 'Cache-Control' && header.value === 'no-store'));
});

test('beranda hanya mengamati anchor lokal, bukan selector nama halaman',async () => {
  const source = await read('index.html');
  assert.match(source,/filter\(link => link.getAttribute\('href'\)\?\.startsWith\('#'\)/);
  assert.doesNotMatch(source,/document.querySelector\(link.getAttribute\('href'\)\)/);
});
test('konfigurasi portal default kosong dan staging',async () => {
  const context = {window:{}}; vm.runInNewContext(await read('portal/config.js'),context);
  const cfg = context.window.MIM_PORTAL_CONFIG;
  assert.equal(cfg.environment,'staging'); assert.equal(cfg.supabaseUrl,''); assert.equal(cfg.publishableKey,'');
});
test('pratinjau berjalan tanpa SDK jaringan dan tidak mengaktifkan penyimpanan',async () => {
  const elements = new Map();
  const element = selector => {
    if (!elements.has(selector)) elements.set(selector,{textContent:'',addEventListener(){}});
    return elements.get(selector);
  };
  const context = {URLSearchParams,location:{hash:''},window:{MIM_PORTAL_CONFIG:{environment:'staging',supabaseUrl:'',publishableKey:''}},document:{querySelector:element}};
  vm.createContext(context);
  vm.runInContext(await read('portal/ppdb-data.js'),context);
  vm.runInContext(await read('portal/app.js'),context);
  await new Promise(resolve => setImmediate(resolve));
  assert.match(element('#connection').textContent,/Mode pratinjau/);
  assert.match(element('#connection').textContent,/Tidak ada data yang disimpan/);
});
test('portal tidak menyimpan PII di browser dan meng-escape tampilan dinamis',async () => {
  const code = await read('portal/app.js');
  assert.doesNotMatch(code,/localStorage|sessionStorage|\.innerHTML\s*=\s*row\./);
  assert.match(code,/persistSession:false/);
  assert.match(code,/esc\(a.applicant_name\)/);
  const declaration = code.split('\n').find(line => line.includes('const esc ='));
  const context = {};
  vm.runInNewContext(declaration + '\nglobalThis.result = esc(String.fromCharCode(60,34,39,38,62));',context);
  assert.equal(context.result, String.fromCharCode(38)+'#60;'+String.fromCharCode(38)+'#34;'+String.fromCharCode(38)+'#39;'+String.fromCharCode(38)+'#38;'+String.fromCharCode(38)+'#62;');
  assert.match(code,/cfg\.supabaseUrl\)\.hostname === 'tlouagpcnbqatvliwhwb.supabase.co'/);
});
test('migrasi mengisolasi tabel lama dan tidak memberi hak tulis aplikasi langsung',async () => {
  const sql = await read('supabase/migrations/202612050001_ppdb_staging.sql');
  assert.doesNotMatch(sql,/alter table public\.(ppdb_applications|user_roles)|drop table/i);
  assert.match(sql,/owner_id = auth.uid\(\)/);
  assert.match(sql,/email_confirmed_at is not null/);
  assert.match(sql,/r='admin'.*a.status='verification'/);
  assert.match(sql,/a.version <> p_version/);
  assert.doesNotMatch(sql,/grant (insert|update|delete).*admission_applications/i);
  assert.match(sql,/'admission-private-staging',false/);
});
test('validasi media membatasi MIME dan ekstensi untuk kedua modul',async () => {
  const code = await read('admin-live.js');
  assert.equal((code.match(/validateMedia\(file\);/g)||[]).length,2);
  assert.match(code,/allowed\[file.type\]\?\.includes\(ext\)/);
  assert.match(code,/connection.textContent=failed.length/);
});
test('build memakai allowlist dan CI tidak melakukan deployment',async () => {
  const source = await read('scripts/build.mjs');
  assert.doesNotMatch(source,/cp\('\.'/);
  assert.match(source,/cp\('portal'/);
  const ci = await read('.github/workflows/check.yml');
  assert.doesNotMatch(ci,/run:.*(deploy|supabase db push)/);
});
