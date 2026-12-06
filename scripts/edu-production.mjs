// Explicit approved operations. No Auth/password/invite/callback changes and no public seeds.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {querySQL,readonlyQuery,checkProject,migrationPath} from './edu-db.mjs';
import {runTest} from './edu-rls-test.mjs';
const owner='3add700a-cd52-462c-a257-90d5c8b5d863';
const quote=s=>"'"+s.replaceAll("'","''")+"'";
export async function verify(){
 const result=await querySQL(`select (select count(*) from public.edu_items) as items,(select count(*) from public.edu_items where state='draft' and author_id='${owner}' and version=1 and reviewer_id is null and reviewed_version is null and payload->>'author'='' and payload->>'license'='') as private_outlines,(select count(*) from public.edu_catalog()) as published,(select count(*) from public.edu_versions) as snapshots,(select count(*) from public.edu_audit) as mutation_audits,(select count(*) from public.edu_role_audit) as role_audits,(select jsonb_agg(role order by role) from public.edu_roles where user_id='${owner}') as owner_roles`);
 const source=await readFile(migrationPath,'utf8');
 const ledger=await readonlyQuery(`select version,name,statements from supabase_migrations.schema_migrations where version='202612060002'`);
 if(ledger.length!==1||ledger[0].name!=='edu_hub'||ledger[0].statements?.length!==1||ledger[0].statements[0]!==source)throw Error('Ledger tidak cocok dengan sumber exact.');
 console.log('EDU_STATE',JSON.stringify(result));
 console.log('LEDGER exact source matched; SHA256',createHash('sha256').update(source).digest('hex'));
 console.log('EDU_RLS',JSON.stringify(await readonlyQuery("select tablename,rowsecurity from pg_tables where schemaname='public' and tablename like 'edu_%' order by tablename")));
 return result;
}
async function main(){
 await checkProject();
 const cmd=process.argv[2];
 if(cmd==='apply'){
  const before=await readonlyQuery("select version,name from supabase_migrations.schema_migrations order by version");
  if(JSON.stringify(before)!==JSON.stringify([{version:'202612050001',name:'ppdb_staging'},{version:'202612060001',name:'ppdb_closed_production'}]))throw Error('Ledger berubah atau migrasi sudah diterapkan; audit dahulu.');
  const collisions=await readonlyQuery("select proname from pg_proc join pg_namespace n on n.oid=pronamespace where n.nspname='public' and proname like 'edu_%' union all select tablename from pg_tables where schemaname='public' and tablename like 'edu_%'");
  if(collisions.length)throw Error('Nama Edu sudah ada; tidak ada mutasi.');
  // Mandatory fresh test, exact byte hash checked again before live apply.
  const tested=await runTest();
  const source=await readFile(migrationPath,'utf8');
  if(createHash('sha256').update(source).digest('hex')!==tested.hash)throw Error('Sumber berubah setelah tes.');
  await querySQL(`begin; select pg_advisory_xact_lock(202612060002); do $$ begin if exists(select 1 from supabase_migrations.schema_migrations where version>='202612060002') then raise exception 'EDU_LEDGER_CHANGED'; end if; end $$;\n${source}\ninsert into supabase_migrations.schema_migrations(version,name,statements) values('202612060002','edu_hub',array[${quote(source)}]::text[]); commit;`);
  console.log('PASS migration + exact ledger atomic commit; schema reload requested.');
  await verify();
 }else if(cmd==='provision'){
  const users=await readonlyQuery("select id,email,email_confirmed_at is not null as confirmed,deleted_at is null as active from auth.users where lower(email)='jrjoehero@gmail.com'");
  if(users.length!==1||users[0].id!==owner||users[0].email!=='jrjoehero@gmail.com'||!users[0].confirmed||!users[0].active)throw Error('Exact confirmed owner tidak cocok; tidak ada mutasi.');
  await verify();
  const themes=['literasi-numerasi','akhlak','pembelajaran-aktif'];
  const titles=['Kerangka literasi dan numerasi — perlu dilengkapi','Kerangka akhlak — perlu dilengkapi','Kerangka pembelajaran aktif — perlu dilengkapi'];
  const drafts=themes.map((theme,i)=>({title:titles[i],objectives:'',grade:'1',theme,kind:'sumber-ajar',tools:'',steps:'',assessment:'',adaptation:'',sources:'',author:'',license:''}));
  await querySQL(`begin; select pg_advisory_xact_lock(202612060002);
  do $$ begin if (select count(*) from auth.users where id='${owner}' and email='jrjoehero@gmail.com' and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<now()))<>1 then raise exception 'EDU_OWNER_CHANGED'; end if; end $$;
  with added as (insert into public.edu_roles(user_id,role) select '${owner}',r from unnest(array['edu_author','edu_reviewer','edu_publisher']) r on conflict do nothing returning user_id,role)
  insert into public.edu_role_audit(user_id,role,action,approved_by) select user_id,role,'grant','Explicit owner authorization 2026-12-06; exact confirmed identity rechecked' from added;
  select set_config('request.jwt.claim.sub','${owner}',true);
  ${drafts.map(p=>`do $$ begin if not exists(select 1 from public.edu_items where author_id='${owner}' and payload->>'title'=${quote(p.title)}) then perform public.edu_save(null,0,${quote(JSON.stringify(p))}::jsonb); end if; end $$;`).join('\n')}
  commit;`);
  const state=(await verify())[0];
  if(Number(state.items)!==3||Number(state.private_outlines)!==3||Number(state.published)!==0||Number(state.role_audits)!==3||Number(state.mutation_audits)!==3)throw Error('Provision committed; state perlu inspeksi manual.');
  console.log('PASS exact confirmed owner: 3 explicit roles, 3 incomplete private outlines, zero publication. No Auth changes.');
 }else if(cmd==='verify')await verify();
 else throw Error('Gunakan apply, provision, atau verify.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
