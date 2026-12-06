// Real HTTP Auth/RLS integration. No email delivery; temporary synthetic fixtures only.
import {randomUUID,randomBytes} from 'node:crypto';
import {management,readonlyQuery} from './ppdb-audit.mjs';
const project='tlouagpcnbqatvliwhwb', base=`https://${project}.supabase.co`;
const run=randomUUID(), period=randomUUID(), draft=randomUUID(), submitted=randomUUID();
const users=[]; let fixtures=false, assertions=0;
const sql=query=>management(`projects/${project}/database/query`,{method:'POST',body:{query}});
function check(value,label){if(!value)throw Error('Assertion gagal: '+label);assertions++;console.log('PASS:',label);}
let publicKey,serviceKey;
async function request(path,{method='GET',body,token,admin=false}={}){
 const r=await fetch(base+path,{method,headers:{apikey:admin?serviceKey:publicKey,Authorization:'Bearer '+(admin?serviceKey:(token||publicKey)),'Content-Type':'application/json',Prefer:'return=representation'},...(body?{body:JSON.stringify(body)}:{})});
 const text=await r.text();let data;try{data=JSON.parse(text);}catch{data=null;}
 return {ok:r.ok,status:r.status,data};
}
const denied=(r)=>!r.ok;
try{
 const keys=await management(`projects/${project}/api-keys`);
 publicKey=keys.find(k=>k.type==='publishable')?.api_key;
 serviceKey=keys.find(k=>k.name==='service_role')?.api_key;
 if(!publicKey||!serviceKey)throw Error('Key pengujian tidak tersedia.');
 for(let i=0;i<4;i++){
  const password=randomBytes(30).toString('base64url');
  const email=`ppdb-http-${run}-${i}@example.invalid`;
  const created=await request('/auth/v1/admin/users',{method:'POST',admin:true,body:{email,password,email_confirm:true,user_metadata:{ppdb_synthetic_run:run}}});
  if(!created.ok||!created.data.id)throw Error('Pembuatan akun sintetis gagal; respons disembunyikan.');
  users.push({id:created.data.id,email,password});
  const login=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
  check(login.ok&&!!login.data.access_token,'login HTTP sintetis '+i);
  users[i].token=login.data.access_token;
 }
 const [a,b,op,admin]=users;
 fixtures=true;
 await sql(`begin;
 update public.admission_service_settings set registration_enabled=true where id;
 insert into public.admission_periods(id,title,opens_at,closes_at,enabled) values('${period}','UJI SINTETIS TERTUTUP ${run}',now()-interval '2 hours',now()-interval '1 hour',false);
 insert into public.admission_roles(user_id,role) values('${op.id}','operator'),('${admin.id}','admin');
 insert into public.admission_applications(id,owner_id,period_id,applicant_name,birth_date,parent_name,phone,address,privacy_version,status)
 values('${draft}','${a.id}','${period}','Siswa Sintetis Draft','2020-01-01','Wali Sintetis','08000000000','Alamat sintetis pengujian','ppdb-2026-12-06','draft'),('${submitted}','${a.id}','${period}','Siswa Sintetis Diajukan','2020-01-01','Wali Sintetis','08000000000','Alamat sintetis pengujian','ppdb-2026-12-06','submitted');
 update public.admission_service_settings set registration_enabled=false where id; commit;`);
 const blockedPeriod=await request('/rest/v1/admission_periods',{method:'POST',token:admin.token,body:{title:'UJI DITOLAK TIDAK DIPUBLIKASIKAN',opens_at:'2020-01-01T00:00:00Z',closes_at:'2020-01-02T00:00:00Z',enabled:true}});
 check(denied(blockedPeriod),'server menolak publikasi bahkan oleh administrator saat closed');
 const settingsWrite=await request('/rest/v1/admission_service_settings?id=eq.true',{method:'PATCH',token:admin.token,body:{registration_enabled:true}});
 check(denied(settingsWrite),'administrator browser tidak dapat membuka pengunci layanan');
 const claim=await request('/rest/v1/rpc/admission_claim_admin',{method:'POST',token:a.token,body:{}});
 check(claim.ok&&claim.data===false,'akun confirmed tanpa undangan tidak dapat mengklaim admin');
 const fixtureFilter=`id=in.(${draft},${submitted})&select=id,status,version`;
 let r=await request('/rest/v1/admission_applications?'+fixtureFilter,{token:a.token});
 check(r.ok&&r.data.length===2,'wali melihat data milik sendiri');
 r=await request('/rest/v1/admission_applications?'+fixtureFilter,{token:b.token});
 check(r.ok&&r.data.length===0,'wali lain tidak dapat membaca data');
 r=await request('/rest/v1/admission_applications?'+fixtureFilter);
 check(denied(r),'anon tidak dapat membaca data');
 r=await request('/rest/v1/admission_applications?'+fixtureFilter,{token:op.token});
 check(r.ok&&r.data.length===1&&r.data[0].id===submitted,'operator tidak melihat draft');
 r=await request('/rest/v1/admission_periods?id=eq.'+period);
 check(r.ok&&r.data.length===0,'periode sintetis tidak terlihat publik');
 r=await request('/rest/v1/admission_roles',{method:'POST',token:a.token,body:{user_id:a.id,role:'admin'}});
 check(denied(r),'wali tidak dapat menaikkan peran sendiri');
 r=await request('/rest/v1/admission_applications?id=eq.'+draft,{method:'PATCH',token:a.token,body:{status:'accepted'}});
 check(denied(r),'penulisan langsung aplikasi ditolak');
 const transition=(token,id,next,version,note='')=>request('/rest/v1/rpc/admission_transition',{method:'POST',token,body:{p_id:id,p_next:next,p_note:note,p_version:version}});
 check(denied(await transition(a.token,draft,'submitted',1)),'pengajuan ditolak saat periode tutup');
 check(denied(await transition(b.token,submitted,'verification',1)),'wali lain tidak dapat memverifikasi');
 check((await transition(op.token,submitted,'verification',1)).ok,'operator memulai verifikasi');
 check(denied(await transition(op.token,submitted,'accepted',2)),'operator tidak dapat menetapkan diterima');
 check(denied(await transition(admin.token,submitted,'accepted',1)),'versi kedaluwarsa ditolak');
 check((await transition(admin.token,submitted,'accepted',2)).ok,'administrator menetapkan keputusan');
 r=await request('/rest/v1/admission_audit?application_id=eq.'+submitted,{token:b.token});
 check(r.ok&&r.data.length===0,'audit tidak bocor ke wali lain');
 r=await request('/auth/v1/logout',{method:'POST',token:a.token});
 check(r.ok,'logout HTTP berhasil');
 console.log(`HTTP Auth/RLS: ${assertions} assertions lulus. Email/recovery/browser belum diuji.`);
}catch(e){console.error(e.message);process.exitCode=1;}
finally{
 try{
  if(fixtures)await sql(`begin; delete from public.admission_audit where application_id in ('${draft}','${submitted}'); delete from public.admission_applications where id in ('${draft}','${submitted}'); delete from public.admission_periods where id='${period}'; delete from public.admission_roles where user_id in (${users.map(u=>`'${u.id}'`).join(',')}); commit;`);
  for(const u of users){const r=await request('/auth/v1/admin/users/'+u.id,{method:'DELETE',admin:true});if(!r.ok)throw Error('Pembersihan akun sintetis gagal.');}
  const rows=await readonlyQuery(`select count(*) as total from auth.users where email like 'ppdb-http-${run}-%@example.invalid'`);
  check(Number(rows[0].total)===0,'seluruh akun sintetis telah dihapus');
  console.log('CLEANUP OK: data/peran/periode sintetis dibersihkan; SMTP dan akun nyata tidak diubah.');
 }catch(e){console.error('CLEANUP BLOCKER run='+run+': '+e.message);process.exitCode=1;}
}
