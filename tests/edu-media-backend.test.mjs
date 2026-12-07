import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fixture,invalidMedia,migrationPath} from '../scripts/edu-media-db.mjs';
const sql=await readFile(migrationPath,'utf8');
test('media migration is additive, private, uses current-version snapshots and narrow grants',()=>{
 assert.equal((sql.match(/add column media jsonb default null/g)||[]).length,2);
 assert.match(sql,/where id=new.item_id and version=new.version/);
 assert.match(sql,/new.version<>old.version\+1/);
 assert.match(sql,/new.state not in \('draft','withdrawn'\)/);
 assert.match(sql,/r.state<>'draft'/);
 assert.match(sql,/where id=p_id for update/);
 assert.match(sql,/r.author_id<>auth.uid\(\)/);
 assert.match(sql,/insert into public.edu_versions/);assert.match(sql,/insert into public.edu_audit/);
 assert.doesNotMatch(sql,/create (?:or replace )?function public.edu_catalog|disable trigger|grant .* on (?:table|public.edu_items)|update public.edu_roles/i);
 assert.equal((sql.match(/grant execute/g)||[]).length,1);
 assert.match(sql,/grant execute on function public.edu_save_media\(uuid,integer,jsonb\) to authenticated/);
});
test('recursive contract covers keys/types/bounds/references and sufficient invalid fixtures',()=>{
 for(const s of ['schema_version','guide','cards','activities','worksheet','card_ids','options','feedback','correct','target'])assert.ok(sql.includes("'"+s+"'"));
 for(const s of ['pencil','book','seed','plant','person','water','box','grid','meeting','emotion','match','count','choice','deliberate'])assert.ok(sql.includes("'"+s+"'"));
 assert.match(sql,/6000/);assert.match(sql,/2000/);assert.match(sql,/between 0 and 100/);
 assert.match(sql,/between 2 and 8/);assert.match(sql,/between 1 and 24/);
 assert.match(sql,/EDU_MEDIA_REFERENCE/);assert.match(sql,/EDU_MEDIA_DUPLICATE/);
 assert.ok(invalidMedia().length>=40);assert.equal(fixture().cards.length,3);
});
test('runner protects private diagnostics, exact ledger and atomic author RPC persistence',async()=>{
 const runner=await readFile('scripts/edu-media-db.mjs','utf8');
 assert.match(runner,/await runTest\(\)/);assert.match(runner,/statements,\[source\]/);
 assert.match(runner,/set local role authenticated;select public.edu_save_media/);
 assert.match(runner,/r.media=.*r.version=/);assert.match(runner,/i.payload is distinct from b.payload/);
 assert.doesNotMatch(runner,/console\.(?:log|error)\([^\n]*(?:JSON.stringify\(input\)|JSON.stringify\(rows\)|e\.message)/);
});
