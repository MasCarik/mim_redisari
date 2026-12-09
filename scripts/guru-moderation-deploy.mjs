// Deploy only the existing MIM function through its isolated approved profile.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {management} from './ppdb-audit.mjs';
assert.ok(!process.env.SUPABASE_ACCESS_TOKEN&&!process.env.SUPABASE_PROFILE,'No global overrides allowed');
const project='tlouagpcnbqatvliwhwb';
const p=(await management('projects')).find(p=>p.id===project);
assert.equal(p?.organization_id,'kwvtdopejvrweqexgbhj');
const before=(await management('projects/'+project+'/functions')).find(f=>f.slug==='guru-moderation');
if(before)assert.equal(before.verify_jwt,true);
const home=path.join(os.homedir(),'.supabase-sessions','mim-redisari');mkdirSync(home,{recursive:true,mode:0o700});
const r=spawnSync('cmd.exe',['/d','/s','/c','npx --yes supabase@2.76.15 --profile supabase/profiles/mim.json functions deploy guru-moderation --project-ref '+project+' --use-api'],{env:{...process.env,USERPROFILE:home,HOME:home},encoding:'utf8'});
// CLI output contains paths/metadata only, but keep unexpected diagnostics private.
if(r.status!==0)throw Error('Isolated MIM deployment failed; no secret/config fallback attempted');
const after=(await management('projects/'+project+'/functions')).find(f=>f.slug==='guru-moderation');assert.equal(after.verify_jwt,true);assert.ok(after.version>(before?.version||0));console.log(JSON.stringify({project,slug:after.slug,before:before?.version||0,version:after.version,verify_jwt:after.verify_jwt,status:after.status}));
