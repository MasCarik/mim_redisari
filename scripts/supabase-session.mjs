import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { mkdirSync } from 'node:fs';

export const sessions = Object.freeze({
  champion: Object.freeze({
    profile: 'tka-champion-johan-digital-lab',
    project: 'xhuceetgvzcnoiwvbrdu',
    organization: 'adkyjldfvrfccyomormi',
    label: 'TKA TryOn Champion / Johan Digital Lab'
  }),
  mim: Object.freeze({
    profile: 'mim-redisari',
    project: 'tlouagpcnbqatvliwhwb',
    organization: 'kwvtdopejvrweqexgbhj',
    label: 'MIM Redisari / SiBUMDes'
  })
});

export function invocation(alias, action, env = process.env) {
  const session = Object.hasOwn(sessions, alias) ? sessions[alias] : null;
  if (!session || !['login', 'check'].includes(action)) {
    throw new Error('Gunakan alias champion atau mim dan aksi login atau check.');
  }
  // Token global dapat mendahului kredensial profil. Jangan izinkan fallback lintas akun.
  if (env.SUPABASE_ACCESS_TOKEN || env.SUPABASE_PROFILE) {
    throw new Error('Hapus SUPABASE_ACCESS_TOKEN dan SUPABASE_PROFILE dari terminal ini agar profil tidak tertimpa.');
  }
  const args = ['--yes', 'supabase@2.76.15', '--profile', `supabase/profiles/${alias}.json`];
  args.push(...(action === 'login'
    ? ['login', '--name', session.profile]
    : ['--debug', 'projects', 'list', '--output', 'json']));
  return { session, args };
}

export function verifyProject(alias, projects) {
  const expected = sessions[alias];
  if (!expected || !Array.isArray(projects)) throw new Error('Daftar proyek tidak valid.');
  const project = projects.find(item => item.id === expected.project);
  if (!project || (expected.organization && project.organization_id !== expected.organization)) {
    throw new Error('Profil belum memiliki akses ke proyek tujuan yang ditetapkan. Tidak ada fallback ke akun atau proyek lain.');
  }
  return { profile: expected.profile, project: project.id, name: project.name, organization: project.organization_id };
}

function main() {
  const [alias, action = 'check', ...extra] = process.argv.slice(2);
  if (extra.length) throw new Error('Argumen tambahan tidak diizinkan.');
  const { session, args } = invocation(alias, action);
  console.log(`Jalur: ${session.label}\nProfil: ${session.profile}\nProyek tujuan: ${session.project}`);
  // Seluruh argumen berasal dari allowlist; jangan meneruskan input bebas ke cmd.
  const windows = process.platform === 'win32';
  const sessionHome = path.join(os.homedir(), '.supabase-sessions', session.profile);
  mkdirSync(sessionHome, { recursive: true, mode: 0o700 });
  const result = spawnSync(windows ? 'cmd.exe' : 'npx', windows ? ['/d', '/s', '/c', `npx ${args.join(' ')}`] : args, {
    stdio: action === 'login' ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    env: { ...process.env, USERPROFILE: sessionHome, HOME: sessionHome }
  });
  if (result.error || result.status !== 0) {
    throw new Error('Sesi belum siap atau CLI gagal. Jalankan login untuk profil ini di terminal interaktif; sesi bawaan tidak diubah.');
  }
  if (action === 'login') {
    console.log('Login selesai. Jalankan check untuk memastikan akses proyek tujuan.');
    return;
  }
  const debug = result.stderr || '';
  const ownProfile = debug.includes(`Using access token for profile: ${session.profile}`);
  const ownFile = debug.includes('Using access token from file:') && debug.includes(sessionHome);
  if ((!ownProfile && !ownFile) || debug.includes('Using access token from credentials store')) {
    throw new Error('CLI memakai sumber kredensial fallback yang tidak diizinkan. Login profil ini terlebih dahulu.');
  }
  let projects;
  try { projects = JSON.parse(result.stdout); }
  catch { throw new Error('Respons CLI tidak dapat diverifikasi. Tidak ada perubahan database.'); }
  console.log(JSON.stringify(verifyProject(alias, projects), null, 2));
  console.log('Akses proyek terverifikasi. Tidak ada migrasi, link, atau deployment yang dijalankan.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
