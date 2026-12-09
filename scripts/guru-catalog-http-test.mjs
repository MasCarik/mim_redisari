// Real MIM HTTP; exact synthetic fixture cleanup, credentials only in memory.
import {randomUUID,randomBytes} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {management} from './ppdb-audit.mjs';
import {checkProject,project,sql,quote} from './guru-db.mjs';
import {membership,counts} from './guru-catalog-db.mjs';
import {catalogue,createTemplate,profileFields} from '../portal/guru/catalog.js';
import {profile,assignment,document} from './guru-rls-test.mjs';
const run=randomUUID(),users=[],base=`https://${project}.supabase.co`;let pub,service,before,n=0,stage='init';
function check(v,label){if(!v)throw Error(label);n++;}
async function req(path,body,token,admin=false,method='POST'){const r=await fetch(base+path,{method,signal:AbortSignal.timeout(25000),headers:{apikey:admin?service:pub,...(admin||token?{Authorization:'Bearer '+(admin?service:token)}:{}),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});return {ok:r.ok,status:r.status,data:await r.json().catch(()=>null)};}
const rpc=(name,body,u)=>req('/rest/v1/rpc/'+name,body,u?.token);
try{
 await checkProject();before=await membership();const keys=await management(`projects/${project}/api-keys`);pub=keys.find(k=>k.type==='publishable')?.api_key;service=keys.find(k=>k.name==='service_role')?.api_key;check(pub&&service,'keys');
 for(let i=0;i<3;i++){stage='auth';const email=`guru-catalog-${run}-${i}@example.invalid`,password=randomBytes(32).toString('base64url');let r=await req('/auth/v1/admin/users',{email,password,email_confirm:true,user_metadata:{guru_member:true}},null,true);check(r.ok&&r.data.id,'create');const u={id:r.data.id,email};users.push(u);if(i<2)await sql(`insert into public.guru_members(user_id,active) values(${quote(u.id)},true)`);r=await req('/auth/v1/token?grant_type=password',{email,password});check(r.ok&&r.data.access_token,'login');u.token=r.data.access_token;}
 const [one,two,none]=users;let r=await rpc('guru_save_profile',{p_id:null,p_version:0,p_payload:{...profile,...Object.fromEntries(profileFields.map(f=>[f.key,'Synthetic']))}},one);check(r.ok,'extended profile');const pid=r.data;
 r=await rpc('guru_save_assignment',{p_id:null,p_version:0,p_payload:assignment(pid)},one);check(r.ok,'assignment');const aid=r.data;
 for(const id of ['prota','analisis-asesmen','jurnal-mengajar','refleksi-guru','absensi-kosong','supervisi']){
 stage=id;const payload=createTemplate(id,{grade:'6'},{name:'Synthetic'}),body={p_id:null,p_version:0,p_assignment:aid,p_payload:payload};
 r=await rpc('guru_save_document',body,one);check(r.ok&&typeof r.data==='string','typed save');const did=r.data;
 r=await rpc('guru_history',{p_id:did},one);const snap=r.data?.[0]?.snapshot?.template;check(r.ok&&isDeepStrictEqual(snap,{...catalogue.find(d=>d.id===id),status:'draft',format:'guru-catalog-v1'}),'trusted snapshot');
 r=await rpc('guru_save_document',{...body,p_id:did,p_version:1,p_payload:{...payload,title:'Synthetic revision'}},one);check(r.ok,'revision');
 r=await rpc('guru_save_document',{...body,p_id:did,p_version:1},one);check(r.status===409&&r.data?.code==='PT409','conflict');
 r=await rpc('guru_history',{p_id:did},one);check(r.ok&&r.data.length===2&&r.data[0].payload.title===payload.title&&isDeepStrictEqual(r.data[0].snapshot.template,snap),'immutable history');
 r=await rpc('guru_history',{p_id:did},two);check(!r.ok,'owner isolation');
 r=await rpc('guru_save_document',{...body,p_payload:{...payload,snapshot:{}}},one);check(!r.ok&&r.data?.code==='22023','snapshot injection');
 r=await rpc('guru_save_document',body,none);check(!r.ok,'nonmember');
 if(id==='absensi-kosong'){const bad=structuredClone(payload);bad.tables.attendance=[{name:'Synthetic',dates:'',notes:''}];r=await rpc('guru_save_document',{...body,p_payload:bad},one);check(!r.ok&&r.data?.code==='22023','print privacy');}
 }
 stage='legacy';for(const kind of ['perencanaan','asesmen','jurnal','refleksi']){r=await rpc('guru_save_document',{p_id:null,p_version:0,p_assignment:aid,p_payload:document(kind)},one);check(r.ok,'legacy');}
 console.log('PASS CATALOG HTTP',JSON.stringify({assertions:n,templates:6,categories:4}));
}catch(e){console.error('CATALOG_HTTP_FAILED stage='+stage+' label='+e.message.replace(/[^a-zA-Z0-9 _-]/g,'').slice(0,80));process.exitCode=1;}
finally{try{if(users.length){const ids=users.map(u=>quote(u.id)).join(',');await sql(`begin;lock table public.guru_versions,public.guru_audit in access exclusive mode;
 do $$ begin if (select count(*) from auth.users where ${users.map(u=>`(id=${quote(u.id)} and email=${quote(u.email)})`).join(' or ')})<>${users.length} then raise exception 'GURU_CLEANUP';end if;end $$;
 alter table public.guru_versions disable trigger guru_versions_immutable;alter table public.guru_audit disable trigger guru_audit_immutable;
 delete from public.guru_versions where owner_id in (${ids});delete from public.guru_audit where owner_id in (${ids});delete from public.guru_documents where owner_id in (${ids});delete from public.guru_assignments where owner_id in (${ids});delete from public.guru_profiles where owner_id in (${ids});delete from public.guru_members where user_id in (${ids});
 alter table public.guru_versions enable trigger guru_versions_immutable;alter table public.guru_audit enable trigger guru_audit_immutable;commit;`);
 for(const u of users){const r=await req('/auth/v1/admin/users/'+u.id,undefined,null,true,'DELETE');check(r.ok,'Auth cleanup');}
 const left=await sql(`select (select count(*) from auth.users where id in (${ids}))+(select count(*) from public.guru_members where user_id in (${ids}))+(select count(*) from public.guru_profiles where owner_id in (${ids}))+(select count(*) from public.guru_assignments where owner_id in (${ids}))+(select count(*) from public.guru_documents where owner_id in (${ids}))+(select count(*) from public.guru_versions where owner_id in (${ids}))+(select count(*) from public.guru_audit where owner_id in (${ids})) total`);check(Number(left[0].total)===0,'zero fixture leftovers');}
 check(isDeepStrictEqual(before,await membership()),'membership unchanged');console.log('CLEANUP PASS',JSON.stringify({assertions:n,fixtureLeftovers:0,membershipUnchanged:true,counts:await counts()}));
}catch{console.error('CLEANUP_BLOCKER run='+run);process.exitCode=1;}}
