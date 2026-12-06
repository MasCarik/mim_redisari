import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { portalConfig, serializePortalConfig } from '../scripts/portal-config.mjs';
const valid = { PPDB_SUPABASE_URL: 'https://abcdefghijklmnopqrst.supabase.co', PPDB_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test-only' };
test('build PPDB tetap aman tanpa konfigurasi dan menolak konfigurasi sebagian', () => {
  assert.equal(portalConfig({}).supabaseUrl, '');
  assert.throws(() => portalConfig({ PPDB_SUPABASE_URL: valid.PPDB_SUPABASE_URL }));
  assert.throws(() => portalConfig({ PPDB_SUPABASE_PUBLISHABLE_KEY: valid.PPDB_SUPABASE_PUBLISHABLE_KEY }));
});
test('konfigurasi PPDB menolak proyek lama, URL tidak valid, serta secret', () => {
  for (const url of ['https://tlouagpcnbqatvliwhwb.supabase.co', 'http://abcdefghijklmnopqrst.supabase.co', 'https://example.com', valid.PPDB_SUPABASE_URL + '/rest/v1', valid.PPDB_SUPABASE_URL + '?key=x']) {
    assert.throws(() => portalConfig({ ...valid, PPDB_SUPABASE_URL: url }));
  }
  for (const key of ['sb_secret_example', 'eyJservice-role', 'sb_publishable_test\nsecret']) {
    assert.throws(() => portalConfig({ ...valid, PPDB_SUPABASE_PUBLISHABLE_KEY: key }));
  }
});
test('hanya variabel publik yang diizinkan masuk konfigurasi browser', () => {
  const config = portalConfig({ ...valid, SUPABASE_SERVICE_ROLE_KEY: 'DO_NOT_EXPOSE', VERCEL_TOKEN: 'DO_NOT_EXPOSE' });
  const js = serializePortalConfig(config);
  assert.doesNotMatch(js, /DO_NOT_EXPOSE|VERCEL_TOKEN|SERVICE_ROLE/);
  const context = { window: {} };
  vm.runInNewContext(js, context);
  assert.equal(context.window.MIM_PORTAL_CONFIG.supabaseUrl, valid.PPDB_SUPABASE_URL);
  assert.equal(Object.isFrozen(context.window.MIM_PORTAL_CONFIG), true);
});
