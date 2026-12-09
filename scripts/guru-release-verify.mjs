// Read-only exact-SHA Git release verification. Credentials stay in process memory.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {management} from './ppdb-audit.mjs';
const sha=execFileSync('git',['rev-parse','HEAD']).toString().trim();
assert.equal(execFileSync('git',['ls-remote','origin','refs/heads/main']).toString().split(/\s+/)[0],sha);
const credential=execFileSync('git',['credential','fill'],{input:'protocol=https\nhost=github.com\nusername=MasCarik\n\n',encoding:'utf8'});
const fields=Object.fromEntries(credential.trim().split('\n').map(l=>{const i=l.indexOf('=');return [l.slice(0,i),l.slice(i+1)];}));
assert.equal(fields.username,'MasCarik');assert.ok(fields.password);
let deployment;
for(let i=0;i<60;i++){
 const r=await fetch('https://api.github.com/repos/MasCarik/mim_redisari/commits/'+sha+'/status',{headers:{Authorization:'Bearer '+fields.password,Accept:'application/vnd.github+json'}});
 assert.equal(r.status,200);const s=(await r.json()).statuses.find(s=>s.context==='Vercel');
 if(s?.state==='success'){deployment={state:s.state,context:s.context,url:s.target_url,description:s.description};break;}
 assert.ok(!['failure','error'].includes(s?.state),'Vercel Git deployment failed');
 await new Promise(r=>setTimeout(r,15000));
}
assert.ok(deployment,'No exact-SHA Vercel success');
const base='https://mim-redisari.vercel.app';
const files=['portal/guru/index.html','portal/guru/app.js','portal/guru/api.js','portal/guru/catalog.js','portal/guru/catalog-editor.js','portal/guru/exporter.js','portal/guru/structured-export.js','portal/guru/guru.css','portal/guru/template.html','assets/bu-kamad.js','assets/bu-kamad-engine.js'];
const hash=b=>createHash('sha256').update(b).digest('hex'),hashes={};
for(const file of files){
 const r=await fetch(base+'/'+file+'?verify='+sha,{cache:'no-store'});assert.equal(r.status,200,file);
 const bytes=Buffer.from(await r.arrayBuffer());hashes[file]=hash(bytes);
 assert.equal(hashes[file],hash(execFileSync('git',['show',sha+':'+file])),file+' byte mismatch');
 console.log('BYTE_SHA256',file,hashes[file]);
}
const r=await fetch(base+'/portal/config.js?verify='+sha,{cache:'no-store'});assert.equal(r.status,200);
const text=await r.text(),sandbox={window:{}};vm.runInNewContext(text,sandbox);const config=sandbox.window.MIM_PORTAL_CONFIG;
assert.equal(config.environment,'production-closed');assert.equal(config.supabaseUrl,'https://tlouagpcnbqatvliwhwb.supabase.co');
assert.match(config.publishableKey,/^sb_publishable_/);hashes['portal/config.js']=hash(Buffer.from(text));
assert.equal(hashes['portal/config.js'],hash(await readFile('dist/portal/config.js')),'Production config changed');
const internalPaths={};for(const file of ['docs/GURU-AKTIVASI-2026-12-08.md','scripts/guru-release-verify.mjs','supabase/functions/guru-moderation/index.ts','supabase/functions/guru-moderation/validation.js','supabase/guru-references.json','supabase/migrations/202612070003_guru_catalog.sql','supabase/profiles/mim.json','tests/guru-moderation.test.mjs','.env']){
 const r=await fetch(base+'/'+file,{cache:'no-store'});internalPaths[file]=r.status;await r.body?.cancel();assert.equal(r.status,404,file);
}
const denial=await fetch(config.supabaseUrl+'/functions/v1/guru-moderation',{method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},body:'{}'});assert.equal(denial.status,401);await denial.body?.cancel();
const functions=(await management('projects/tlouagpcnbqatvliwhwb/functions')).filter(f=>['guru-moderation','bu-kamad-ai'].includes(f.slug)).map(({slug,version,status,verify_jwt})=>({slug,version,status,verify_jwt}));
for(const [slug,version] of [['guru-moderation',9],['bu-kamad-ai',22]]){const f=functions.find(f=>f.slug===slug);assert.equal(f?.version,version);assert.equal(f.status,'ACTIVE');assert.equal(f.verify_jwt,true);}
const proof={sha,url:base,verifiedAt:new Date().toISOString(),deployment,hashes,internalPaths,config:'production-closed unchanged',anonymousModeration:401,functions,directVercelReady:'not independently attested',providerTraffic:0};
await mkdir('.vercel',{recursive:true});await writeFile('.vercel/guru-final-git-release-proof.json',JSON.stringify(proof,null,2));console.log(JSON.stringify(proof,null,2));
