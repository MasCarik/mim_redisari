// Real Auth REST; synthetic fixtures only. Tokens/passwords remain in memory.
import {randomUUID,randomBytes} from 'node:crypto';
import {management} from './ppdb-audit.mjs';
import {checkProject,project,sql,quote} from './guru-db.mjs';
import {profile,assignment,document} from './guru-rls-test.mjs';
const base=`https://${project}.supabase.co`,run=randomUUID(),users=[];
let publicKey,serviceKey,n=0,stage='init';
const check=(v,label)=>{if(!v)throw Error(label);n++;};
async function request(path,body,token,admin=false,method='POST'){
 const r=await fetch(base+path,{method,signal:AbortSignal.timeout(20000),headers:{apikey:admin?serviceKey:publicKey,...((token||admin)?{Authorization:'Bearer '+(admin?serviceKey:token)}:{}),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
 return {ok:r.ok,status:r.status,data:await r.json().catch(()=>null)};
}
const rpc=(name,body,token)=>request('/rest/v1/rpc/'+name,body,token);
try{
 await checkProject();const keys=await management(`projects/${project}/api-keys`);publicKey=keys.find(k=>k.type==='publishable')?.api_key;serviceKey=keys.find(k=>k.name==='service_role')?.api_key;check(publicKey&&serviceKey,'keys');
 for(const role of ['member','member','none']){
 stage='create';const email=`guru-http-${run}-${users.length}@example.invalid`,password=randomBytes(32).toString('base64url');
 const c=await request('/auth/v1/admin/users',{email,password,email_confirm:true,user_metadata:{role:'admin',guru_member:true,accessmanager:true}},null,true);check(c.ok&&c.data.id,'create');
 const u={id:c.data.id,email,password,role};users.push(u);
 if(role==='member')await sql(`insert into public.guru_members(user_id,active) values(${quote(u.id)},true)`);
 const login=await request('/auth/v1/token?grant_type=password',{email,password});check(login.ok&&login.data.access_token,'login');u.token=login.data.access_token;
 }
 const [one,two,none]=users;
 stage='workspace';let r=await rpc('guru_workspace',{},none.token);check(r.ok&&r.data.member===false&&r.data.documents.length===0,'metadata not membership');
 r=await rpc('guru_workspace',{});check([401,403].includes(r.status),'anonymous');
 stage='profile';r=await rpc('guru_save_profile',{p_id:null,p_version:0,p_payload:profile},one.token);check(r.ok&&typeof r.data==='string','profile');const pid=r.data;
 stage='assignment';r=await rpc('guru_save_assignment',{p_id:null,p_version:0,p_payload:assignment(pid)},one.token);check(r.ok&&typeof r.data==='string','assignment');const aid=r.data;
 stage='document';const body={p_id:null,p_version:0,p_assignment:aid,p_payload:{...document('perencanaan'),title:'SYNTHETIC '+run}};
 r=await rpc('guru_save_document',body,one.token);check(r.ok&&typeof r.data==='string','document');const did=r.data;
 r=await rpc('guru_workspace',{},two.token);check(r.ok&&r.data.member&&r.data.documents.length===0,'other owner hidden');
 r=await rpc('guru_history',{p_id:did},two.token);check(!r.ok,'other history denied');
 r=await rpc('guru_save_assignment',{p_id:null,p_version:0,p_payload:assignment(pid)},two.token);check(!r.ok,'cross profile denied');
 stage='reopen';const login=await request('/auth/v1/token?grant_type=password',{email:one.email,password:one.password});check(login.ok&&login.data.access_token,'fresh login');one.token=login.data.access_token;
 r=await rpc('guru_workspace',{},one.token);check(r.ok&&r.data.documents.some(d=>d.id===did&&d.version===1&&d.snapshot.references.version===1),'persist reopen');
 r=await rpc('guru_save_document',{...body,p_id:did,p_version:1,p_payload:{...body.p_payload,reflection:'Synthetic revision'}},one.token);check(r.ok&&r.data===did,'version two');
 stage='conflict';
 const conflicts=[['guru_save_profile',{p_id:pid,p_version:0,p_payload:profile}],['guru_save_assignment',{p_id:aid,p_version:0,p_payload:assignment(pid)}],['guru_save_document',{...body,p_id:did,p_version:1}]];
 for(const [name,payload] of conflicts){const started=Date.now();r=await rpc(name,payload,one.token);console.log('CONFLICT_METADATA',JSON.stringify({resource:name,status:r.status,code:r.data?.code==='PT409'?'PT409':'unexpected',duration_ms:Date.now()-started}));check(!r.ok&&r.status===409&&r.data?.code==='PT409'&&r.data?.message==='GURU_CONFLICT','stale conflict HTTP 409');}
 r=await rpc('guru_workspace',{},one.token);check(r.ok&&r.data.profiles.find(p=>p.id===pid)?.version===1&&r.data.assignments.find(a=>a.id===aid)?.version===1&&r.data.documents.find(d=>d.id===did)?.version===2,'conflict no version mutation');
 stage='history';
 r=await rpc('guru_history',{p_id:did},one.token);check(r.ok&&r.data.length===2&&r.data[0].payload.reflection===''&&r.data[1].payload.reflection==='Synthetic revision','immutable history');
 r=await rpc('guru_save_document',{...body,p_payload:{...body.p_payload,owner_id:two.id}},one.token);check(!r.ok&&r.data?.code==='22023','owner injection');
 r=await rpc('guru_save_profile',{p_id:null,p_version:0,p_payload:profile},none.token);check(!r.ok,'no member save');
 if(process.argv.includes('--browser')){stage='browser';const {runBrowser}=await import('./guru-live-browser-test.mjs');await runBrowser({base,publicKey,user:one,rpc,check});}
 stage='revoke';await sql(`update public.guru_members set active=false where user_id=${quote(one.id)}`);
 r=await rpc('guru_workspace',{},one.token);check(r.ok&&r.data.member===false&&r.data.documents.length===0,'revocation immediate');
 r=await rpc('guru_history',{p_id:did},one.token);check(!r.ok,'revocation history');
 stage='conflict-result';
 console.log(`PASS Guru HTTP: ${n} assertions; synthetic Auth login/save/reopen/conflict/history/isolation/revocation. Login owner nyata TIDAK diuji.`);
}catch(e){const code=String(e.cause?.code||'');console.error('Tes HTTP Guru gagal pada tahap '+stage+'; network_code='+(/^[A-Z_]+$/.test(code)?code:'withheld')+'; respons privat disembunyikan.');process.exitCode=1;}
finally{
 try{
 if(users.length){
 const ids=users.map(u=>quote(u.id)).join(',');
 // Exact random-run Auth ownership is verified before scoped cleanup. No wildcard deletes.
 await sql(`begin;lock table public.guru_versions,public.guru_audit in access exclusive mode;
 do $$ begin if (select count(*) from auth.users where id in (${ids}) and email like 'guru-http-${run}-%@example.invalid')<>${users.length} then raise exception 'GURU_CLEANUP';end if;end $$;
 alter table public.guru_versions disable trigger guru_versions_immutable;alter table public.guru_audit disable trigger guru_audit_immutable;
 delete from public.guru_versions where owner_id in (${ids});delete from public.guru_audit where owner_id in (${ids});delete from public.guru_documents where owner_id in (${ids});delete from public.guru_assignments where owner_id in (${ids});delete from public.guru_profiles where owner_id in (${ids});delete from public.guru_members where user_id in (${ids});
 alter table public.guru_versions enable trigger guru_versions_immutable;alter table public.guru_audit enable trigger guru_audit_immutable;commit;`);
 for(const u of users){const r=await request('/auth/v1/admin/users/'+u.id,undefined,null,true,'DELETE');check(r.ok,'delete Auth');}
 const left=await sql(`select (select count(*) from auth.users where id in (${ids}))+(select count(*) from public.guru_members where user_id in (${ids}))+(select count(*) from public.guru_profiles where owner_id in (${ids}))+(select count(*) from public.guru_assignments where owner_id in (${ids}))+(select count(*) from public.guru_documents where owner_id in (${ids}))+(select count(*) from public.guru_versions where owner_id in (${ids}))+(select count(*) from public.guru_audit where owner_id in (${ids})) as total`);check(Number(left[0].total)===0,'zero leftovers');
 }
 console.log(`CLEANUP PASS: exact fixture only; ${n} total assertions including cleanup; no real membership grants.`);
 }catch{console.error('CLEANUP BLOCKER run '+run+'; detail privat disembunyikan.');process.exitCode=1;}
}
