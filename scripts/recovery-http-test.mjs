// Actual backend roundtrip for ONE random TEST identity. Secrets stay in memory.
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {management} from './ppdb-audit.mjs';
const project='tlouagpcnbqatvliwhwb',base=`https://${project}.supabase.co`,run=randomUUID();
let id,serviceKey,publicKey;
async function request(route,body,{admin=false,token,method='POST'}={}){
 const r=await fetch(base+'/auth/v1/'+route,{method,headers:{apikey:admin?serviceKey:publicKey,...((admin||token)?{Authorization:'Bearer '+(admin?serviceKey:token)}:{}),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
 return {ok:r.ok,status:r.status,data:await r.json().catch(()=>null)};
}
try{
 const keys=await management(`projects/${project}/api-keys`);serviceKey=keys.find(k=>k.name==='service_role')?.api_key;publicKey=keys.find(k=>k.type==='publishable')?.api_key;assert.ok(serviceKey&&publicKey,'Existing keys available');
 const email=`recovery-test-${run}@example.invalid`,oldPassword=randomBytes(30).toString('base64url'),newPassword=randomBytes(30).toString('base64url');
 let r=await request('admin/users',{email,password:oldPassword,email_confirm:true,user_metadata:{recovery_synthetic_run:run}},{admin:true});
 assert.ok(r.ok&&r.data.id,'Create TEST identity');id=r.data.id;
 r=await request('admin/generate_link',{type:'recovery',email,options:{redirect_to:'https://mim-redisari.vercel.app/portal/'}},{admin:true});assert.ok(r.ok&&r.data.hashed_token,'Generate TEST-only recovery (no email sent)');
 r=await request('verify',{type:'recovery',token_hash:r.data.hashed_token});assert.ok(r.ok&&r.data.access_token&&r.data.user.id===id,'Verify recovery');const token=r.data.access_token;
 r=await request('user',undefined,{token,method:'GET'});assert.ok(r.ok&&r.data.id===id,'Verify session user');
 r=await request('user',{password:newPassword},{token,method:'PUT'});assert.ok(r.ok&&r.data.id===id,'Backend password update');
 r=await request('logout?scope=local',{}, {token});assert.ok(r.ok,'Signout recovery session');
 r=await request('token?grant_type=password',{email,password:newPassword});assert.ok(r.ok&&r.data.user.id===id,'New password login');
 const loginToken=r.data.access_token;
 r=await request('token?grant_type=password',{email,password:oldPassword});assert.equal(r.ok,false,'Old password rejected');assert.equal(r.status,400);
 r=await request('logout',{}, {token:loginToken});assert.ok(r.ok,'Signout test login');
 console.log('PASS ACTUAL backend: TEST recovery verify -> verified user -> update -> signout -> new password accepted / old rejected. No owner reset/login; no email sent.');
}catch(error){console.error('Recovery backend test failed: '+error.message);process.exitCode=1;}
finally{
 if(id){try{const r=await request('admin/users/'+id,undefined,{admin:true,method:'DELETE'});assert.ok(r.ok,'Delete exact TEST identity');const check=await request('admin/users/'+id,undefined,{admin:true,method:'GET'});assert.equal(check.status,404);console.log('CLEANUP OK: exact temporary TEST identity deleted; no roles/drafts changed.');}catch{console.error('CLEANUP BLOCKER: temporary recovery TEST identity '+id);process.exitCode=1;}}
}
