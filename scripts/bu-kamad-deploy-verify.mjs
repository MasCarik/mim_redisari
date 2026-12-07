// Read-only exact-commit Git deployment proof. GCM credential remains in process memory.
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const sha=execFileSync('git',['rev-parse','HEAD']).toString().trim();
assert.equal(execFileSync('git',['ls-remote','origin','refs/heads/main']).toString().split(/\s+/)[0],sha);
const credential=execFileSync('git',['credential','fill'],{input:'protocol=https\nhost=github.com\nusername=MasCarik\n\n',encoding:'utf8'});
const credentialFields=Object.fromEntries(credential.trim().split('\n').map(line=>{const at=line.indexOf('=');return [line.slice(0,at),line.slice(at+1)];}));
assert.equal(credentialFields.username,'MasCarik','Unexpected GCM account');
const token=credentialFields.password;assert.ok(token,'Pinned GCM session required');
async function api(route){const r=await fetch('https://api.github.com/repos/MasCarik/mim_redisari/'+route,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}});assert.equal(r.status,200,'GitHub metadata HTTP '+r.status);return r.json();}
let proof;
for(let i=0;i<40;i++){
 const combined=await api('commits/'+sha+'/status');
 const status=combined.statuses.find(s=>s.context==='Vercel');
 if(status?.state==='success')proof={sha,state:status.state,context:status.context,url:status.target_url,description:status.description};
 if(['failure','error'].includes(status?.state))throw Error('Vercel Git commit deployment failed');
 if(proof)break;await new Promise(r=>setTimeout(r,15000));
}
assert.ok(proof,'Exact commit deployment success not observed');console.log('GITHUB_DEPLOYMENT',JSON.stringify(proof));
const files=['index.html','profil.html','fasilitas.html','kegiatan.html','galeri.html','inspirasi.html','portal/index.html','assets/bu-kamad.js','assets/bu-kamad.css','assets/bu-kamad-engine.js','assets/bu-kamad-knowledge.js','assets/bu-kamad-policy.js','assets/bu-kamad-word.js','portal/edu/workspace.js','assets/navigasi.js','assets/navigasi.css','portal/app.js'];
const base='https://mim-redisari.vercel.app',normalize=x=>x.replaceAll('\r\n','\n');
for(const file of files){const r=await fetch(base+'/'+file+'?verify='+sha,{cache:'no-store'});assert.equal(r.status,200,file);assert.equal(normalize(await r.text()),normalize(await readFile(file,'utf8')),'Production source differs '+file);console.log('SOURCE_MATCH',file);}
const config=await(await fetch(base+'/portal/config.js',{cache:'no-store'})).text();assert.match(config,/production-closed/);assert.match(config,/tlouagpcnbqatvliwhwb/);
// Anonymous catalog read only, never reads private content or mutates records.
const key=config.match(/sb_publishable_[A-Za-z0-9_-]+/)?.[0];assert.ok(key);
const catalog=await fetch('https://tlouagpcnbqatvliwhwb.supabase.co/rest/v1/rpc/edu_catalog',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:'{}'});assert.equal(catalog.status,200);assert.deepEqual(await catalog.json(),[]);
console.log('PUBLIC_CATALOG_EMPTY; PPDB_PRODUCTION_CLOSED; no private database state inspected');
await writeFile('.vercel/bu-kamad-deploy-proof.json',JSON.stringify({...proof,sourceFiles:files,publicCatalog:0,ppdb:'production-closed',directVercelReady:'not verified'},null,2));
