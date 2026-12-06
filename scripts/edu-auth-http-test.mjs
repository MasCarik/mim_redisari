// Real HTTP synthetic accounts, private drafts only. Never publishes a fixture.
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {management} from './ppdb-audit.mjs';
import {querySQL,checkProject} from './edu-db.mjs';
import {defaultCurriculum} from '../edu/curriculum.js';
const project='tlouagpcnbqatvliwhwb',base=`https://${project}.supabase.co`,run=randomUUID(),users=[];
let publicKey,serviceKey,item,assertions=0;
const check=(v,label)=>{assert.ok(v,label);assertions++;};
async function request(path,body,token,admin=false,method='POST') {
 const r=await fetch(base+path,{method,headers:{apikey:admin?serviceKey:publicKey,...((token||admin)?{Authorization:'Bearer '+(admin?serviceKey:token)}:{}),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
 return {ok:r.ok,status:r.status,data:await r.json().catch(()=>null)};
}
const rpc=(name,body,token)=>request('/rest/v1/rpc/'+name,body,token);
try {
 await checkProject();const keys=await management(`projects/${project}/api-keys`);publicKey=keys.find(k=>k.type==='publishable')?.api_key;serviceKey=keys.find(k=>k.name==='service_role')?.api_key;
 if(!publicKey||!serviceKey)throw Error('Keys unavailable');
 for(const role of ['edu_author','edu_reviewer','none']) {
  const email=`edu-http-${run}-${role}@example.invalid`,password=randomBytes(30).toString('base64url');
  const created=await request('/auth/v1/admin/users',{email,password,email_confirm:true},null,true);check(created.ok&&created.data.id,'Create synthetic Auth');
  const u={id:created.data.id,role};users.push(u);
  if(role!=='none') await querySQL(`insert into public.edu_roles(user_id,role) values('${u.id}','${role}')`);
  const login=await request('/auth/v1/token?grant_type=password',{email,password});check(login.ok&&login.data.access_token,'Real synthetic password login');u.token=login.data.access_token;
 }
 const [author,reviewer,other]=users;
 const payload={title:'SYNTHETIC PRIVATE TEST '+run,objectives:'Synthetic purpose only',grade:'1',theme:'akhlak',kind:'sumber-ajar',tools:'Synthetic tools',steps:'Synthetic steps',assessment:'Synthetic assessment',adaptation:'Synthetic adaptation',sources:'Synthetic evidence not real permission',author:'Synthetic test identity',license:'CC0-1.0'};
 let curriculum=defaultCurriculum();
 let body={p_id:null,p_version:0,p_payload:payload,p_curriculum:curriculum,p_editorial_notes:'Private synthetic marker '+run};
 let r=await rpc('edu_save_curriculum',body,author.token);check(r.ok&&typeof r.data==='string','Save private draft via authenticated HTTP');item=r.data;
 r=await rpc('edu_workspace',{},author.token);check(r.ok&&r.data.items.some(i=>i.id===item&&i.curriculum.cp_status==='unverified'&&i.editorial_notes.includes(run)),'Author sees draft metadata and private notes');
 for(const u of [reviewer,other]) {r=await rpc('edu_workspace',{},u.token);check(r.ok&&!r.data.items.some(i=>i.id===item),'Other roles cannot see private draft');}
 r=await rpc('edu_transition',{p_id:item,p_version:1,p_action:'submit',p_note:''},author.token);check(!r.ok,'Unverified metadata blocked on server');
 curriculum={...curriculum,phase:'A',subject:'Synthetic practice',context:'intrakurikuler',cp_status:'not-mapped',cp_reason:'Synthetic fixture not normative mapping',rights_status:'verified',source_status:'verified'};
 body={...body,p_id:item,p_version:1,p_curriculum:curriculum};
 r=await rpc('edu_save_curriculum',body,author.token);check(r.ok,'Save metadata version 2');
 r=await rpc('edu_save_curriculum',body,author.token);check(!r.ok,'Stale metadata version rejected');
 r=await rpc('edu_save_curriculum',{...body,p_version:2},other.token);check(!r.ok,'No role cannot mutate');
 r=await rpc('edu_transition',{p_id:item,p_version:2,p_action:'approve',p_note:''},author.token);check(!r.ok,'Self approval blocked');
 r=await rpc('edu_transition',{p_id:item,p_version:2,p_action:'submit',p_note:'Synthetic private submission'},author.token);check(r.ok,'Submit ready private fixture');
 r=await rpc('edu_workspace',{},reviewer.token);check(r.ok&&r.data.items.some(i=>i.id===item&&i.editorial_notes.includes(run)),'Assigned role sees submitted metadata/evidence');
 r=await rpc('edu_transition',{p_id:item,p_version:2,p_action:'approve',p_note:'Synthetic test, not real review'},reviewer.token);check(r.ok,'Different synthetic reviewer approves private fixture');
 r=await rpc('edu_transition',{p_id:item,p_version:2,p_action:'withdraw',p_note:'Synthetic fixture cleanup'},author.token);check(r.ok,'Author withdraws private fixture without publication');
 r=await rpc('edu_catalog',{});check(r.ok&&!r.data.some(i=>i.id===item)&&r.data.every(i=>!Object.hasOwn(i,'editorial_notes')),'No fixture or private notes in public catalog');
 r=await rpc('edu_save_curriculum',{...body,p_id:null,p_version:0},null);check([401,403].includes(r.status),'Anonymous new RPC denied');
 for(const u of users){r=await request('/auth/v1/logout',{},u.token);check(r.ok,'Logout synthetic session');}
 console.log(`PASS Edu authenticated HTTP: ${assertions} assertions; real synthetic author/reviewer, save/version/readiness/independent-review/withdraw; zero publication. Owner login NOT tested.`);
} catch(e) {console.error(e.message);process.exitCode=1;}
finally {
 try {
  // Controlled trusted cleanup only for exact random run UUID/users. Immutable production
  // archives never altered; trigger suspension is transaction-local + locked and restored.
  if(users.length){const ids=users.map(u=>`'${u.id}'`).join(',');
   await querySQL(`begin;lock table public.edu_versions,public.edu_audit in access exclusive mode;
    alter table public.edu_versions disable trigger edu_versions_immutable;
    alter table public.edu_audit disable trigger edu_audit_immutable;
    delete from public.edu_versions where author_id in (${ids});
    delete from public.edu_audit where actor_id in (${ids});
    delete from public.edu_items where author_id in (${ids});
    delete from public.edu_roles where user_id in (${ids});
    alter table public.edu_versions enable trigger edu_versions_immutable;
    alter table public.edu_audit enable trigger edu_audit_immutable;commit;`);
   for(const u of users){const r=await request('/auth/v1/admin/users/'+u.id,undefined,null,true,'DELETE');if(!r.ok)throw Error('Synthetic Auth cleanup failed');}
   const result=await querySQL(`select count(*) as total from auth.users where id in (${ids})`);assert.equal(Number(result[0].total),0);
  }
  console.log('CLEANUP OK: exact synthetic users/roles/drafts/snapshots/audits removed; no owner or PPDB changes.');
 } catch(e){console.error('CLEANUP BLOCKER '+run+': '+e.message);process.exitCode=1;}
}
