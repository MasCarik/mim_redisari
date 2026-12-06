// Live anonymous HTTP only. Publishable key remains in memory; no Auth fixtures/passwords.
import assert from 'node:assert/strict';
import {management} from './ppdb-audit.mjs';
import {checkProject,project} from './edu-db.mjs';
try{
 await checkProject();
 const keys=await management(`projects/${project}/api-keys`);
 const key=keys.find(k=>k.type==='publishable')?.api_key;
 if(!key?.startsWith('sb_publishable_'))throw Error('Publishable key tidak tersedia.');
 const headers={apikey:key,'Content-Type':'application/json'};
 const base=`https://${project}.supabase.co/rest/v1/`;
 let count=0;
 const rpc=async(name,body={})=>fetch(base+'rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store'});
 let r=await rpc('edu_catalog'); assert.equal(r.status,200); assert.deepEqual(await r.json(),[]);count+=2;
 for(const table of ['edu_items','edu_roles','edu_audit','edu_versions','edu_role_audit']){
  r=await fetch(base+table+'?select=*',{headers,cache:'no-store'});
  assert.ok([401,403].includes(r.status),`${table}: expected privilege denial, got ${r.status}`);count++;
 }
 for(const [name,body] of [ ['edu_workspace',{}],['edu_save',{p_id:null,p_version:0,p_payload:{}}],['edu_transition',{p_id:'00000000-0000-4000-8000-000000000000',p_version:1,p_action:'publish',p_note:''}] ]){
  r=await rpc(name,body);assert.ok([401,403].includes(r.status),`${name}: denied, got ${r.status}`);count++;
 }
 r=await fetch(base+'edu_roles',{method:'POST',headers,body:JSON.stringify({user_id:'00000000-0000-4000-8000-000000000000',role:'edu_publisher'})});assert.ok([401,403].includes(r.status));count++;
 console.log(`PASS Edu live HTTP anonymous: ${count} assertions; catalog empty, all tables private, workspace/save/transition/role escalation denied. No Auth users created.`);
}catch(e){console.error(e.message);process.exitCode=1;}
