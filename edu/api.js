export function createAPI(config, fetcher = globalThis.fetch) {
  let session = null;
  const url = config?.supabaseUrl, key = config?.publishableKey;
  let base;
  try { base = new URL(url); } catch { /* Offline preview is intentional. */ }
  const configured = !!(base && base.protocol === 'https:' && /^[a-z0-9]{20}\.supabase\.co$/.test(base.hostname) && base.href === base.origin + '/' && /^sb_publishable_[A-Za-z0-9_-]+$/.test(key));
  async function request(path, body, token, method = 'POST') {
    if (!configured) throw Error('Backend Edu belum dikonfigurasi. Tidak ada data disimpan.');
    let response;
    try { response = await fetcher(base.origin + path,{method,headers:{apikey:key,...(token ? {Authorization:'Bearer ' + token} : {}),...(body === undefined ? {} : {'Content-Type':'application/json'})},body:body === undefined ? undefined : JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}); }
    catch { throw Error('Koneksi terputus / offline. Coba muat ulang saat tersambung.'); }
    if (!response.ok) {
      if (response.status === 401) { session = null; throw Error('Sesi berakhir. Masuk kembali.'); }
      if (response.status === 403) throw Error('Akses Edu ditolak. Peran PPDB tidak memberi akses Edu.');
      if ([400,409].includes(response.status)) throw Error('Operasi ditolak: periksa isian, status, atau versi terbaru dengan Muat ulang.');
      throw Error('Layanan Edu belum tersedia. Coba lagi nanti.');
    }
    if (response.status === 204) return null;
    try { return await response.json(); } catch { throw Error('Respons layanan tidak valid.'); }
  }
  function remember(value) {
    if (!value?.access_token || !value.refresh_token || !Number.isFinite(Number(value.expires_in)) || Number(value.expires_in) <= 0) throw Error('Sesi tidak valid.');
    session = {access_token:value.access_token,refresh_token:value.refresh_token,expiresAt:Date.now() + Number(value.expires_in)*1000};
  }
  async function token() {
    if (!session) throw Error('Masuk terlebih dahulu.');
    if (session.expiresAt < Date.now() + 30000) {
      const refresh = session.refresh_token;
      try { remember(await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:refresh})); }
      catch (error) { session = null; throw error; }
    }
    return session.access_token;
  }
  return {
    configured,
    get authenticated() { return !!session; },
    clear() { session = null; },
    async login(email,password) { session = null; remember(await request('/auth/v1/token?grant_type=password',{email,password})); },
    async callback(value) { session = null; await request('/auth/v1/user',undefined,value.access_token,'GET'); remember(value); },
    async logout() { const access = session?.access_token; session = null; if (access) await request('/auth/v1/logout',undefined,access); },
    async rpc(name,body = {}) {
      if (!['edu_catalog','edu_workspace','edu_save','edu_save_curriculum','edu_transition'].includes(name)) throw Error('RPC tidak diizinkan.');
      return request('/rest/v1/rpc/' + name,body,name === 'edu_catalog' ? undefined : await token());
    }
  };
}
