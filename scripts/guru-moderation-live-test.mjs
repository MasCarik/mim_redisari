// Live synthetic-only test; credentials stay in memory, exact user cleanup.
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {management} from './ppdb-audit.mjs';
import {checkProject,project,sql,quote} from './guru-db.mjs';
import {membership,counts} from './guru-catalog-db.mjs';
import {validateInput,validateOutput,referencesFor} from '../supabase/functions/guru-moderation/validation.js';
import registry from '../supabase/guru-references.json' with {type:'json'};
const run=randomUUID(),users=[],base=`https://${project}.supabase.co`;
let pub,service,before,stage='init';
async function auth(path,body,admin=false,method='POST'){
 const r=await fetch(base+path,{method,signal:AbortSignal.timeout(25000),headers:{apikey:admin?service:pub,'Content-Type':'application/json',...(admin?{Authorization:'Bearer '+service}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data=await r.json().catch(()=>null);assert.ok(r.ok,'Auth operation failed');return data;
}
const input={template:{id:'modul-ajar',version:1},identity:{grade:'4',phase:'B',subject:'matematika',context:'Latihan sintetis pola bilangan tanpa data individu'},values:{objectives:'Mengenali pola bilangan'},tables:{activities:[{stage:'Pembuka',teacher:'Tunjukkan contoh pola',learner:'Amati pola'}]}};
async function call(token,body=input,origin='https://mim-redisari.vercel.app'){
 return fetch(base+'/functions/v1/guru-moderation',{method:'POST',signal:AbortSignal.timeout(40000),headers:{apikey:pub,'Content-Type':'application/json',Origin:origin,...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
}
try{
 await checkProject();before=await membership();const keys=await management(`projects/${project}/api-keys`);pub=keys.find(k=>k.type==='publishable')?.api_key;service=keys.find(k=>k.name==='service_role')?.api_key;assert.ok(pub&&service);
 for(let i=0;i<3;i++){
  stage='fixture';const email=`guru-moderation-${run}-${i}@example.invalid`,password=randomBytes(32).toString('base64url');
  const created=await auth('/auth/v1/admin/users',{email,password,email_confirm:true},true);
  // Admin endpoint requires its isolated in-memory service credential.
  users.push({id:created.id,email});
  if(i<2)await sql(`insert into public.guru_members(user_id,active) values(${quote(created.id)},true)`);
  users[i].token=(await auth('/auth/v1/token?grant_type=password',{email,password})).access_token;
 }
 const [one,two,none]=users;
 for(const [label,token,body,origin,status] of [
  ['anonymous',undefined,input,undefined,401],['invalid JWT','invalid',input,undefined,401],
  ['nonmember',none.token,input,undefined,403],['origin',one.token,input,'https://not-approved.invalid',403],
  ['invalid input',two.token,{...input,owner_id:'forbidden'},undefined,400]
 ]){stage=label;const r=await call(token,body,origin);assert.equal(r.status,status,label);await r.body?.cancel();console.log('PASS boundary',label,status);}
 stage='inactive';await sql(`update public.guru_members set active=false where user_id=${quote(two.id)}`);const denied=await call(two.token);assert.equal(denied.status,403);await denied.body?.cancel();console.log('PASS boundary inactive 403');
 const ringkas={...input,template:{id:'rpp-ringkas',version:1},values:{topic:'Pola bilangan',duration:'35',objectives:'Mengenali dan menjelaskan pola bilangan'},tables:{}};
 for(const synthetic of [input,ringkas]){
  if(synthetic===ringkas) await new Promise(resolve=>setTimeout(resolve,65000));
  stage='live Groq '+synthetic.template.id;const r=await call(one.token,synthetic),out=await r.json();assert.equal(r.status,200,'Groq HTTP '+r.status+' '+String(out.error||''));
  validateOutput(out,validateInput(synthetic),referencesFor(registry));assert.equal(r.headers.get('access-control-allow-origin'),'https://mim-redisari.vercel.app');assert.equal(r.headers.get('cache-control'),'no-store');
  assert.ok(Object.keys(out.fieldSuggestions).length+Object.keys(out.tableSuggestions).length>0,'Must propose a useful suggestion');
  console.log('PASS MODERATION LIVE',JSON.stringify({template:synthetic.template.id,model:'openai/gpt-oss-120b',validatedOutput:true,fieldSuggestions:Object.keys(out.fieldSuggestions).length,tableSuggestions:Object.keys(out.tableSuggestions).length,automaticSave:false}));
 }
}catch(e){console.error('MODERATION_LIVE_FAILED',stage,String(e.message).slice(0,140));process.exitCode=1;}
finally{
 try{
  for(const u of users){await sql(`begin;do $$ begin if not exists(select 1 from auth.users where id=${quote(u.id)} and email=${quote(u.email)}) then raise exception 'GURU_CLEANUP';end if;end $$;delete from public.guru_members where user_id=${quote(u.id)};commit;`);await auth('/auth/v1/admin/users/'+u.id,undefined,true,'DELETE');}
  if(users.length){const ids=users.map(u=>quote(u.id)).join(',');const left=await sql(`select (select count(*) from auth.users where id in (${ids}))+(select count(*) from public.guru_members where user_id in (${ids})) total`);assert.equal(Number(left[0].total),0);}
  assert.ok(isDeepStrictEqual(before,await membership()));console.log('CLEANUP PASS',JSON.stringify({fixtureLeftovers:0,membershipUnchanged:true,counts:await counts()}));
 }catch{console.error('CLEANUP_BLOCKER run='+run);process.exitCode=1;}
}
