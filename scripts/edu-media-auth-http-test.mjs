// Real authenticated HTTP, exact synthetic fixtures only. No owner login or publication.
import {randomUUID,randomBytes} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {mkdir,writeFile} from 'node:fs/promises';
import {management} from './ppdb-audit.mjs';
import {checkProject,querySQL,readonlyQuery,project} from './edu-db.mjs';
import {fixture,payload,j,q,safety} from './edu-media-db.mjs';
const base=`https://${project}.supabase.co`,run=randomUUID(),users=[];
let key,service,item,n=0,passed=false;
const check=(v,label)=>{if(!v)throw Error('HTTP_TEST_'+label);n++;};
async function request(path,body,token,admin=false,method='POST'){
 const r=await fetch(base+path,{method,headers:{apikey:admin?service:key,...(token||admin?{Authorization:'Bearer '+(admin?service:token)}:{}),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
 return {ok:r.ok,status:r.status,data:await r.json().catch(()=>null)};
}
const rpc=(name,body,token)=>request('/rest/v1/rpc/'+name,body,token);
try{
 await checkProject();const keys=await management(`projects/${project}/api-keys`);key=keys.find(k=>k.type==='publishable')?.api_key;service=keys.find(k=>k.name==='service_role')?.api_key;check(key&&service,'KEYS');
 for(const role of ['edu_author','edu_author','edu_reviewer','edu_publisher','none']){
  const email=`edu-media-${run}-${users.length}@example.invalid`,password=randomBytes(30).toString('base64url');
  const created=await request('/auth/v1/admin/users',{email,password,email_confirm:true},null,true);check(created.ok&&created.data.id,'CREATE');const u={id:created.data.id,role};users.push(u);
  if(role!=='none')await querySQL(`insert into public.edu_roles(user_id,role) values('${u.id}','${role}')`);
  const login=await request('/auth/v1/token?grant_type=password',{email,password});check(login.ok&&login.data.access_token,'LOGIN');u.token=login.data.access_token;
 }
 const author=users[0],m=fixture();
 let r=await rpc('edu_save',{p_id:null,p_version:0,p_payload:payload},author.token);check(r.ok&&typeof r.data==='string','DRAFT');item=r.data;
 const body={p_id:item,p_version:1,p_media:m};
 r=await rpc('edu_save_media',body,author.token);check(r.ok&&r.data===item,'MEDIA_SAVE');
 // PostgREST can retry SQLSTATE 40001 until gateway timeout. In that case prove
 // rejection by trusted unchanged-version/snapshot/audit checks, never retry a save.
 const versionDenied=async(response,version,label)=>{
  check(!response.ok&&(response.data?.code==='40001'||response.status===504),label);
  const rows=await readonlyQuery(`select version from public.edu_items where id='${item}'`);check(rows[0]?.version===version,label+'_UNCHANGED');
  if(response.status===504)console.log('HTTP conflict gateway timeout; unchanged database version verified:',label);
 };
 r=await rpc('edu_save_media',body,author.token);await versionDenied(r,2,'STALE');
 r=await rpc('edu_save_media',{...body,p_version:2,p_media:{...m,extra:true}},author.token);check(!r.ok&&r.data?.code==='22023','VALIDATE');
 r=await rpc('edu_workspace',{},author.token);const own=r.data?.items?.find(i=>i.id===item);check(r.ok&&own?.version===2&&isDeepStrictEqual(own.media,m),'WORKSPACE');
 // Direct author SELECT is intentionally permitted by the existing RLS predicate.
 r=await request(`/rest/v1/edu_items?id=eq.${item}&select=id,media`,undefined,author.token,false,'GET');check(r.ok&&r.data.length===1&&r.data[0].media.guide===m.guide,'AUTHOR_RLS');
 for(const u of [...users.slice(1),{token:null}]){
  r=await rpc('edu_save_media',{...body,p_version:2},u.token);check(!r.ok&&[401,403].includes(r.status),'OTHER_SAVE_DENIED');
  r=await rpc('edu_workspace',{},u.token);check(u.token?r.ok&&!r.data.items.some(i=>i.id===item):!r.ok,'OTHER_WORKSPACE');
  r=await request(`/rest/v1/edu_items?id=eq.${item}&select=id,media`,undefined,u.token,false,'GET');check(u.token?r.ok&&r.data.length===0:!r.ok,'OTHER_DIRECT_READ');
  r=await rpc('edu_catalog',{},u.token);check(r.ok&&r.data.every(i=>!Object.hasOwn(i,'media')&&i.id!==item),'CATALOG');
 }
 for(const u of [...users,{token:null}]){
  for(const [table,filter,body] of [['edu_items',`id=eq.${item}`,{media:null,version:3}],['edu_versions',`item_id=eq.${item}`,{media:null}],['edu_audit',`item_id=eq.${item}`,{note:'tamper'}]]){
   r=await request(`/rest/v1/${table}?${filter}`,body,u.token,false,'PATCH');check(!r.ok,'DIRECT_MUTATION_DENIED');
  }
  for(const table of ['edu_versions','edu_audit']){r=await request(`/rest/v1/${table}?item_id=eq.${item}`,undefined,u.token,false,'GET');check(!r.ok,'ARCHIVE_INACCESSIBLE');}
 }
 r=await rpc('edu_save',{p_id:item,p_version:2,p_payload:payload},author.token);check(r.ok,'LEGACY_RETAINS');
 const curriculum={schema_version:1,phase:'A',subject:'Synthetic',context:'intrakurikuler',cp_status:'not-mapped',cp_reference:'',cp_version:'',cp_element:'',cp_citation:'',cp_reason:'Synthetic not mapped',panca_cinta:[],dimensions:[],rights_status:'verified',source_status:'verified'};
 r=await rpc('edu_save_curriculum',{p_id:item,p_version:3,p_payload:payload,p_curriculum:curriculum,p_editorial_notes:'Synthetic'},author.token);check(r.ok,'CURRICULUM_RETAINS');
 r=await rpc('edu_transition',{p_id:item,p_version:4,p_action:'submit',p_note:''},author.token);check(r.ok,'SUBMIT');
 r=await rpc('edu_save_media',{...body,p_version:4},author.token);await versionDenied(r,4,'NON_DRAFT');
 r=await rpc('edu_transition',{p_id:item,p_version:4,p_action:'withdraw',p_note:'Synthetic cleanup'},author.token);check(r.ok,'WITHDRAW');
 r=await rpc('edu_save_media',{...body,p_version:4},author.token);await versionDenied(r,4,'WITHDRAWN_REJECTED');
 const verified=await querySQL(`select (select count(*) from public.edu_versions where item_id='${item}' and version between 2 and 4 and media=${j(m)} and payload=${j(payload)}) as snapshots,(select count(*) from public.edu_audit where item_id='${item}' and action='save') as saves`);check(Number(verified[0].snapshots)===3&&Number(verified[0].saves)===4,'SNAPSHOTS_AUDIT');
 // Actual six private inputs: inspect only IDs, never retrieve their content through HTTP.
 const actual=await readonlyQuery(`select id from public.edu_items where author_id not in (${users.map(u=>q(u.id)).join(',')}) and media is not null`);check(actual.length===6,'ACTUAL_SIX');
 for(const u of [...users,{token:null}]){
  for(const row of actual){r=await request(`/rest/v1/edu_items?id=eq.${row.id}&select=id,media`,undefined,u.token,false,'GET');check(u.token?r.ok&&r.data.length===0:!r.ok,'ACTUAL_PRIVATE_RLS');}
  r=await rpc('edu_workspace',{},u.token);check(u.token?r.ok&&r.data.items.every(i=>!actual.some(x=>x.id===i.id)):!r.ok,'ACTUAL_PRIVATE_WORKSPACE');
 }
 for(const u of users){r=await request('/auth/v1/logout',{},u.token);check(r.ok,'LOGOUT');}
 await safety();passed=true;console.log('PASS real authenticated media HTTP',n,'assertions; no publication.');
}catch(e){console.error(/^HTTP_TEST_[A-Z_]+$/.test(e.message)?e.message:'Media HTTP test failed; private details withheld.');process.exitCode=1;}
finally{
 try{
  if(users.length){const ids=users.map(u=>q(u.id)).join(',');
   await querySQL(`begin;lock table public.edu_versions,public.edu_audit in access exclusive mode;
    alter table public.edu_versions disable trigger edu_versions_immutable;alter table public.edu_audit disable trigger edu_audit_immutable;
    delete from public.edu_versions where author_id in (${ids});delete from public.edu_audit where actor_id in (${ids});delete from public.edu_items where author_id in (${ids});delete from public.edu_roles where user_id in (${ids});
    alter table public.edu_versions enable trigger edu_versions_immutable;alter table public.edu_audit enable trigger edu_audit_immutable;commit;`);
   for(const u of users){const r=await request('/auth/v1/admin/users/'+u.id,undefined,null,true,'DELETE');check(r.ok,'AUTH_CLEANUP');}
   const left=await readonlyQuery(`select (select count(*) from auth.users where id in (${ids}))+(select count(*) from public.edu_roles where user_id in (${ids}))+(select count(*) from public.edu_items where author_id in (${ids}))+(select count(*) from public.edu_versions where author_id in (${ids}))+(select count(*) from public.edu_audit where actor_id in (${ids})) as total`);check(Number(left[0].total)===0,'CLEANUP');
  }
  await mkdir('.vercel/audit',{recursive:true});await writeFile('.vercel/audit/edu-media-http.json',JSON.stringify({at:new Date().toISOString(),run,passed,assertions:n,cleanup:true},null,2));console.log('CLEANUP OK: exact synthetic identities/items/archives/audits removed.');
 }catch{console.error('CLEANUP BLOCKER synthetic run '+run);process.exitCode=1;}
}
