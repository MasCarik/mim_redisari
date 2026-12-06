// Approved operations only. Never print Auth credentials, invitation links, or API bodies.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {management,readonlyQuery} from './ppdb-audit.mjs';
const project='tlouagpcnbqatvliwhwb',email='jrjoehero@gmail.com',redirect='https://mim-redisari.vercel.app/portal/';
const sql=query=>management(`projects/${project}/database/query`,{method:'POST',body:{query}});
const command=process.argv[2];
try {
 if(command==='configure'){
  const auth=await management(`projects/${project}/config/auth`);
  const old=String(auth.uri_allow_list||'').split(',').map(v=>v.trim()).filter(Boolean);
  const allow=[...new Set([...old,redirect])];
  if(!old.includes(redirect))await management(`projects/${project}/config/auth`,{method:'PATCH',body:{uri_allow_list:allow.join(',')}});
  const verify=await management(`projects/${project}/config/auth`);
  if(verify.site_url!==auth.site_url||!old.every(v=>verify.uri_allow_list.split(',').includes(v))||!verify.uri_allow_list.split(',').includes(redirect))throw Error('Verifikasi callback gagal.');
  console.log('OK callback exact HTTPS ditambahkan; Site URL dan allowlist lama dipertahankan.');
  const exists=await readonlyQuery("select to_regclass('public.admission_service_settings') is not null as present");
  if(!exists[0].present)await sql(await readFile('supabase/migrations/202612060001_ppdb_closed_production.sql','utf8'));
  const settings=await readonlyQuery('select registration_enabled,privacy_version from public.admission_service_settings');
  if(settings.length!==1||settings[0].registration_enabled||settings[0].privacy_version!=='ppdb-2026-12-06')throw Error('Pengunci produksi tidak sesuai.');
  console.log('OK migrasi PPDB-only: produksi tertutup, versi privasi produksi, klaim undangan terverifikasi.');
 } else if(command==='build'){
  const keys=await management(`projects/${project}/api-keys`);
  const key=keys.find(k=>k.type==='publishable')?.api_key;
  if(!key)throw Error('Publishable key tidak tersedia.');
  const r=spawnSync(process.execPath,['scripts/build.mjs'],{stdio:'inherit',env:{...process.env,PPDB_MODE:'production-closed',PPDB_SUPABASE_URL:`https://${project}.supabase.co`,PPDB_SUPABASE_PUBLISHABLE_KEY:key}});
  if(r.status!==0)throw Error('Build gagal.');
 } else if(command==='invite'){
  const response=await fetch(redirect,{redirect:'manual'});
  if(response.status!==200||(await response.text()).includes('STAGING · DATA SINTETIS'))throw Error('Callback publik produksi belum siap. Undangan tidak dikirim.');
  let users=await readonlyQuery("select id,email_confirmed_at is not null as confirmed,invited_at is not null as invited from auth.users where lower(email)='jrjoehero@gmail.com'");
  if(users.length>1)throw Error('Email ambigu; tidak ada mutasi.');
  if(users.length===0){
   const keys=await management(`projects/${project}/api-keys`); const key=keys.find(k=>k.name==='service_role')?.api_key;
   if(!key)throw Error('Kredensial undangan tidak tersedia.');
   const r=await fetch(`https://${project}.supabase.co/auth/v1/invite?redirect_to=${encodeURIComponent(redirect)}`,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({email})});
   if(!r.ok)throw Error(`Pengiriman undangan gagal (${r.status}); detail disembunyikan.`);
   console.log('OK API undangan menerima permintaan email. Penerimaan kotak masuk BELUM terverifikasi.');
   users=await readonlyQuery("select id,email_confirmed_at is not null as confirmed,invited_at is not null as invited from auth.users where lower(email)='jrjoehero@gmail.com'");
  }
  const u=users[0]; if(!u||!/^[-a-f0-9]{36}$/.test(u.id))throw Error('Identitas undangan tidak dapat diverifikasi.');
  if(u.confirmed){
   await sql(`insert into public.admission_roles(user_id,role) select id,'admin' from auth.users where id='${u.id}' and lower(email)='${email}' and email_confirmed_at is not null on conflict(user_id) do update set role='admin'`);
   console.log('OK administrator exact email confirmed diberi peran; password tidak diubah.');
  }else if(u.invited){
   await sql(`insert into public.admission_admin_invites(user_id,email) values('${u.id}','${email}') on conflict(user_id) do nothing`);
   console.log('OK undangan pending disiapkan; peran admin baru diklaim setelah konfirmasi email. Tidak ada password ditentukan/reset.');
  }else throw Error('Akun existing belum confirmed dan bukan undangan; tidak diberi peran atau direset.');
 }else throw Error('Gunakan configure, build, atau invite.');
}catch(e){console.error(e.message);process.exitCode=1;}
