import test from 'node:test';
import assert from 'node:assert/strict';
import { invocation, sessions, verifyProject } from '../scripts/supabase-session.mjs';

test('dua jalur memakai profil dan proyek yang berbeda tanpa fallback bawaan', () => {
  assert.notEqual(sessions.champion.profile, sessions.mim.profile);
  assert.notEqual(sessions.champion.project, sessions.mim.project);
  for (const alias of ['champion', 'mim']) {
    const check = invocation(alias, 'check', {});
    assert.ok(check.args.includes(`supabase/profiles/${alias}.json`));
    assert.deepEqual(check.args.slice(-4), ['projects', 'list', '--output', 'json']);
    assert.ok(invocation(alias, 'login', {}).args.includes('login'));
  }
});

test('menolak token global, profil override, aksi berbahaya, dan alias asing', () => {
  assert.throws(() => invocation('mim', 'check', { SUPABASE_ACCESS_TOKEN: 'secret' }));
  assert.throws(() => invocation('mim', 'check', { SUPABASE_PROFILE: 'other' }));
  for (const action of ['db push', 'link', 'logout', 'check & echo unsafe']) {
    assert.throws(() => invocation('mim', action, {}));
  }
  for (const alias of ['other', '__proto__', 'mim & echo unsafe']) {
    assert.throws(() => invocation(alias, 'check', {}));
  }
});

test('akses harus cocok proyek dan organisasi; proyek lain ditolak', () => {
  const champion = { id: sessions.champion.project, organization_id: sessions.champion.organization, name: 'TKA-TryOn' };
  assert.equal(verifyProject('champion', [champion]).project, champion.id);
  assert.throws(() => verifyProject('mim', [champion]));
  assert.throws(() => verifyProject('champion', [{ ...champion, organization_id: 'other' }]));
  assert.throws(() => verifyProject('mim', []));
  assert.equal(verifyProject('mim', [{ id: sessions.mim.project, organization_id: sessions.mim.organization, name: 'MIM' }]).project, sessions.mim.project);
  assert.throws(() => verifyProject('mim', [{ id: sessions.mim.project, organization_id: 'other' }]));
});
