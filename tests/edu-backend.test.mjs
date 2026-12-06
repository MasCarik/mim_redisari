import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fields,choices} from '../edu/core.js';
const sql=await readFile('supabase/migrations/202612060002_edu_hub.sql','utf8');
test('Edu SQL payload contract is exactly the 12 frontend keys and enums',()=>{
 const keys=sql.match(/keys constant text\[\] := array\[([^\]]+)\]/)[1].match(/'([^']+)'/g).map(v=>v.slice(1,-1));
 assert.equal(keys.length,12);assert.deepEqual(keys,Object.keys(fields));
 for(const values of Object.values(choices))for(const v of values)assert.ok(sql.includes("'"+v+"'"));
 assert.match(sql,/<> 12/);assert.match(sql,/EDU_INCOMPLETE/);assert.match(sql,/EDU_INVALID_TEXT/);
});
test('Edu tables all have RLS and default browser grants revoked',()=>{
 const tables=[...sql.matchAll(/create table public\.(edu_\w+)/g)].map(m=>m[1]);
 assert.equal(tables.length,5);
 for(const t of tables)assert.ok(sql.includes(`alter table public.${t} enable row level security`));
 assert.match(sql,/from public,anon,authenticated,service_role/);
 assert.match(sql,/grant select on public.edu_items to authenticated/);
 assert.doesNotMatch(sql,/grant\s+(?:insert|update|delete|all)\b/i);
});
test('Edu functions pin search_path and revoke all default execution',()=>{
 const f=[...sql.matchAll(/create function public\.(edu_\w+)\([^]*?as \$\$/g)];
 assert.equal(f.length,8);
 for(const m of f)assert.match(m[0],/set search_path = pg_catalog, public/);
 assert.match(sql,/revoke all on function/);
 assert.match(sql,/email_confirmed_at is not null/);
});
test('Edu SQL has no legacy inheritance, seeds or extra public fields',()=>{
 assert.doesNotMatch(sql,/admission_|inspirations|raw_user_meta_data|insert into auth.users|jrjoehero/i);
 assert.match(sql,/returns table\(id uuid, version integer, payload jsonb, published_at timestamptz\)/);
 assert.match(sql,/r.author_id<>auth.uid\(\)/);
 assert.match(sql,/r.reviewed_version=r.version/);
 const transition=sql.slice(sql.indexOf('create function public.edu_transition'));
 assert.doesNotMatch(transition,/version=version\+1/);
 assert.match(transition,/where id=p_id and version=p_version and state=r.state/);
 assert.match(sql,/before update or delete on public.edu_versions/);
});
test('Edu tooling is excluded from build and apply mandates preflight SQL test',async()=>{
 const build=await readFile('scripts/build.mjs','utf8');
 assert.doesNotMatch(build,/cp\('(?:scripts|supabase|tests|docs)'/);
 const apply=await readFile('scripts/edu-production.mjs','utf8');
 assert.match(apply,/await runTest\(\)/);assert.match(apply,/schema_migrations\(version,name,statements\)/);
 assert.doesNotMatch(apply.replace(/^\s*\/\/.*$/gm,''),/config\/auth|auth\/v1\/invite|password/);
});
