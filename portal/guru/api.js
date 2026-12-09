// Independent Auth. Tokens never leave this closure except as request headers/bodies.
export class GuruError extends Error { constructor(kind) { super(kind); this.kind=kind; } }
export function createAPI(config, fetcher=globalThis.fetch, now=Date.now) {
 let generation=0, session=null, refreshing=null;
 const active=new Set();
 const valid=()=>/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/.test(config.supabaseUrl||'') && /^sb_publishable_[\w-]+$/.test(config.publishableKey||'');
 const check=g=>{if(g!==generation)throw new GuruError('cancelled');};
 const clear=()=>{generation++;session=null;refreshing=null;for(const c of active)c.abort();active.clear();};
 async function request(path,body,token,g,signal) {
  if(!valid())throw new GuruError('config');
  let response;try{response=await fetcher(config.supabaseUrl.replace(/\/$/,'')+path,{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),cache:'no-store',referrerPolicy:'no-referrer',signal});}catch{check(g);throw new GuruError(signal?.aborted?'cancelled':'network');}
  check(g);let data=null;try{data=await response.json();}catch{}check(g);
  if(!response.ok){const code=data?.code;throw new GuruError(response.status===409||code==='PT409'||response.status===504||code==='40001'?'conflict':response.status===401?'auth':response.status===403||code==='42501'?'access':response.status===400?'validation':'network');}
  return data;
 }
 async function refresh(g) {
  check(g);if(refreshing)return refreshing;
  const token=session?.refresh_token;if(!token)throw new GuruError('auth');
  const flight=(async()=>{try{const data=await request('/auth/v1/token?grant_type=refresh_token',{refresh_token:token},null,g);check(g);session={...data,until:now()+Number(data.expires_in||3600)*1000};}catch(e){if(g===generation)session=null;throw e;}})();
  refreshing=flight;try{await flight;}finally{if(refreshing===flight)refreshing=null;}
 }
 return {
  async moderate(body,{signal}={}){const g=generation;if(!session)throw new GuruError('auth');const controller=new AbortController(),abort=()=>controller.abort();active.add(controller);signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();try{if(session.until<=now()+30000)await refresh(g);check(g);if(controller.signal.aborted)throw new GuruError('cancelled');return await request('/functions/v1/guru-moderation',body,session.access_token,g,controller.signal);}finally{active.delete(controller);signal?.removeEventListener('abort',abort);}},
  configured:valid,
  reset:clear,
  async login(email,password){clear();const g=generation;const data=await request('/auth/v1/token?grant_type=password',{email,password},null,g);check(g);if(!data?.access_token||!data?.refresh_token)throw new GuruError('auth');session={...data,until:now()+Number(data.expires_in||3600)*1000};},
  async logout(){const token=session?.access_token;clear();const g=generation;if(token)try{await request('/auth/v1/logout',{},token,g);}catch{}},
  async rpc(name,body={}){const allowed=['guru_workspace','guru_save_profile','guru_save_assignment','guru_save_document','guru_history'];if(!allowed.includes(name))throw new GuruError('validation');const g=generation;if(!session)throw new GuruError('auth');if(session.until<=now()+30000)await refresh(g);check(g);const token=session.access_token;try{return await request('/rest/v1/rpc/'+name,body,token,g);}catch(e){if(e.kind!=='auth')throw e;check(g);if(session?.access_token===token)await refresh(g);check(g);return request('/rest/v1/rpc/'+name,body,session.access_token,g);}}
 };
}
export const messages={config:'Koneksi layanan belum dikonfigurasi.',auth:'Sesi berakhir atau login ditolak. Silakan masuk kembali.',access:'Akses tidak tersedia. Muat ulang atau hubungi pengelola.',validation:'Isian ditolak. Periksa format dan batas panjang.',conflict:'Versi berubah atau hasil simpan belum pasti (termasuk timeout 504). Muat ulang workspace dan buka versi server; jangan simpan ulang sebelum membandingkan.',network:'Koneksi gagal; hasil simpan mungkin belum pasti. Muat ulang sebelum mencoba kembali.',cancelled:'Operasi dibatalkan.'};
