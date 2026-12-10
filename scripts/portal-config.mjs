// Only explicitly allowlisted PUBLIC configuration may reach browser assets.
export function portalConfig(env = process.env) {
  const url = (env.PPDB_SUPABASE_URL || '').trim();
  const key = (env.PPDB_SUPABASE_PUBLISHABLE_KEY || '').trim();
  const mode = (env.PPDB_MODE || '').trim();
  const closed = mode === 'production-closed';
  const production = closed || mode === 'production-open';
  if (mode && !production) throw Error('PPDB: mode tidak dikenal.');
  if (!url && !key && !production) return { environment: 'staging', supabaseUrl: '', publishableKey: '', privacyVersion: 'staging-1' };
  if (!url || !key) throw Error('PPDB: URL dan publishable key harus diisi bersama.');
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || !/^[a-z0-9]{20}\.supabase\.co$/.test(parsed.hostname) || parsed.username || parsed.password || parsed.port || parsed.search || parsed.hash || !['', '/'].includes(parsed.pathname)) throw Error('PPDB: gunakan URL proyek Supabase HTTPS yang valid.');
  if (production && parsed.hostname !== 'tlouagpcnbqatvliwhwb.supabase.co') throw Error('PPDB: proyek produksi tidak cocok dengan persetujuan.');
  if (!production && parsed.hostname === 'tlouagpcnbqatvliwhwb.supabase.co') throw Error('PPDB: proyek produksi lama ditolak dalam staging.');
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) throw Error('PPDB: hanya publishable key diizinkan, bukan secret atau service-role key.');
  return { environment: production ? mode : 'staging', supabaseUrl: parsed.origin, publishableKey: key, privacyVersion: production ? 'ppdb-2026-12-06' : 'staging-1' };
}
export function serializePortalConfig(config) {
  return '// Generated public PPDB configuration. No server secrets.\nwindow.MIM_PORTAL_CONFIG = Object.freeze(' + JSON.stringify(config).replace(/</g, '\\u003c') + ');\n';
}
