// Read-only Vercel Git deployment and public asset verification; never logs credentials/API bodies.
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const project='prj_Mb4AKLInhZPn3jIvOomc9AdfCYML',team='tka-try-on';
const sha=execFileSync('git',['rev-parse','HEAD']).toString().trim();
const remote=execFileSync('git',['ls-remote','origin','refs/heads/main']).toString().split(/\s+/)[0];
assert.equal(remote,sha,'Remote main differs from HEAD');
const {token}=JSON.parse(await readFile(path.join(process.env.APPDATA,'com.vercel.cli','Data','auth.json'),'utf8'));
if(!token)throw Error('Existing CLI session unavailable');
async function api(route){const r=await fetch('https://api.vercel.com'+route,{headers:{Authorization:'Bearer '+token}});if(!r.ok)throw Error('Vercel read API HTTP '+r.status);return r.json();}
let deployment;
for(let attempt=0;attempt<40;attempt++){
 const list=await api('/v6/deployments?projectId='+project+'&slug='+team+'&target=production&limit=20');
 const candidate=list.deployments.find(d=>d.meta?.githubCommitSha===sha);
 if(candidate){
  console.log('GIT_DEPLOYMENT',candidate.uid,candidate.state||candidate.readyState);
  if(['ERROR','CANCELED'].includes(candidate.state||candidate.readyState))throw Error('Git deployment failed');
  if((candidate.state||candidate.readyState)==='READY'){deployment=await api('/v13/deployments/'+candidate.uid+'?slug='+team);break;}
 }
 await new Promise(resolve=>setTimeout(resolve,15000));
}
assert.ok(deployment,'No READY exact-SHA Git production deployment within polling window');
assert.equal(deployment.meta.githubCommitSha,sha); assert.equal(deployment.target,'production'); assert.equal(deployment.readyState,'READY');
assert.equal(deployment.projectId,project);
const aliases=await api('/v2/deployments/'+deployment.id+'/aliases?slug='+team);
assert.ok(aliases.aliases.some(a=>a.alias==='mim-redisari.vercel.app'),'Production alias not assigned');
const base='https://mim-redisari.vercel.app';
const normalize=text=>text.replaceAll('\r\n','\n');
const recoveryResponse=await fetch(base+'/portal/app.js',{cache:'no-store'});
assert.equal(recoveryResponse.status,200);
assert.equal(normalize(await recoveryResponse.text()),normalize(await readFile('portal/app.js','utf8')),'Production recovery asset differs');
console.log('PASS_DEPLOYED_SOURCE','portal/app.js');
const copyResponse=await fetch(base+'/edu/teacher-copy.js',{cache:'no-store'});
assert.equal(copyResponse.status,200);
assert.equal(normalize(await copyResponse.text()),normalize(await readFile('edu/teacher-copy.js','utf8')));
for(const file of ['edu/media.js','edu/media.css','edu/sumber.html','edu/curriculum.js','edu/references.js','edu/reference-page.js','edu/referensi.html','edu/index.html','edu/detail.html','edu/public.js','edu/core.js','edu/api.js','edu/edu.css','portal/edu/index.html','portal/edu/workspace.js','inspirasi.html','portal/index.html','portal/ppdb.html','portal/panduan.html','portal/pages.css','portal/legacy-route.js']){
 const response=await fetch(base+'/'+file,{cache:'no-store'}); assert.equal(response.status,200,file);
 if(file.startsWith('portal/'))assert.match(response.headers.get('x-robots-tag')||'',/noindex/);
 else assert.doesNotMatch(response.headers.get('x-robots-tag')||'',/noindex/);
 assert.equal(normalize(await response.text()),normalize(await readFile(file,'utf8')),'Deployed source mismatch: '+file);
 console.log('PASS_DEPLOYED_SOURCE',file);
}
const configResponse=await fetch(base+'/portal/config.js',{cache:'no-store'});assert.equal(configResponse.status,200);
const text=await configResponse.text();
assert.match(text,/production-closed/);assert.match(text,/https:\/\/tlouagpcnbqatvliwhwb\.supabase\.co/);
const key=text.match(/sb_publishable_[A-Za-z0-9_-]+/)?.[0];assert.ok(key,'Public key missing');
const catalog=await fetch('https://tlouagpcnbqatvliwhwb.supabase.co/rest/v1/rpc/edu_catalog',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:'{}'});
assert.equal(catalog.status,200);assert.deepEqual(await catalog.json(),[]);
// Anonymous permission checks only: no owner session, mutation or private response logging.
for(const [rpc,body] of [['edu_workspace',{}],['edu_save_media',{p_id:'00000000-0000-0000-0000-000000000000',p_version:0,p_media:null}]]){
 const response=await fetch('https://tlouagpcnbqatvliwhwb.supabase.co/rest/v1/rpc/'+rpc,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.ok([401,403].includes(response.status),'Anonymous RPC not denied: '+rpc);
 console.log('PASS_ANONYMOUS_DENIED',rpc,response.status);
}
for(const file of ['docs/EDU-OPERATOR.md','docs/EDU-MEDIA-2026-12-06.md','docs/EDU-MEDIA-BACKEND-2026-12-06.md','scripts/edu-production.mjs','scripts/edu-media-db.mjs','scripts/edu-media-auth-http-test.mjs','scripts/edu-media-browser-test.mjs','supabase/migrations/202612060002_edu_hub.sql','supabase/migrations/202612060004_edu_media.sql','tests/edu.test.mjs','tests/edu-media.test.mjs','tests/edu-media-backend.test.mjs','.vercel/private/edu-media-input.json','.vercel/edu-media-input.json']){
 const r=await fetch(base+'/'+file,{cache:'no-store'});assert.equal(r.status,404,'Nonpublic path exposed: '+file);
}
console.log('VERIFIED_PRODUCTION',JSON.stringify({sha,deployment:deployment.id,url:'https://'+deployment.url,target:deployment.target,state:deployment.readyState,alias:base,catalogPublished:0,mode:'production-closed'}));
