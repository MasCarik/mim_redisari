// Trusted MIM tooling; no credentials, SQL or remote error bodies are logged.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {checkProject,readonlyQuery,project} from './edu-db.mjs';
import {profileToken} from './ppdb-audit.mjs';
export {checkProject,readonlyQuery,project};
export const migrationPath='supabase/migrations/202612070001_guru.sql';
export const correctionPath='supabase/migrations/202612070002_guru_conflict.sql';
export async function correctionSource(){
 const s=await readFile(correctionPath,'utf8'),original=await source();
 const f=original.split('\n').find(l=>l.startsWith('create function public.guru_save_resource('));
 const expected=f.replace('create function','create or replace function').replaceAll("errcode='40001'","errcode='PT409'");
 if(!s.includes(expected)||s.includes("errcode='40001'"))throw Error('Koreksi fungsi tidak cocok.');
 return s;
}
export const quote=s=>"'"+s.replaceAll("'","''")+"'";
export const json=v=>quote(JSON.stringify(v))+'::jsonb';
export const digest=s=>createHash('sha256').update(s).digest('hex');
export async function sql(q){
 const r=await fetch(`https://api.supabase.com/v1/projects/${project}/database/query`,{method:'POST',signal:AbortSignal.timeout(90000),headers:{Authorization:'Bearer '+profileToken(),'Content-Type':'application/json'},body:JSON.stringify({query:q})});
 if(!r.ok){const body=await r.json().catch(()=>({}));const text=String(body.message||body.error||'');const label=text.match(/TEST_FAILED_[A-Z0-9_]+|GURU_(?:LEDGER|ACL|CLEANUP)|ERROR:\s+[0-9A-Z]{5}/g)?.join(' ')||'detail disembunyikan';throw Error('Operasi database Guru gagal: '+r.status+' '+label);}
 return r.json();
}
export async function source(){
 const s=await readFile(migrationPath,'utf8'),raw=await readFile('supabase/guru-references.json','utf8');
 const seed=`insert into public.guru_references(version,sha256,payload) values(1,${quote(digest(raw))},${json(JSON.parse(raw))});`;
 if(!s.includes(seed))throw Error('Registry tidak cocok dengan seed migrasi beku.');
 return s;
}
export async function audit(){
 await checkProject();
 console.log('LEDGER',JSON.stringify(await readonlyQuery('select version,name from supabase_migrations.schema_migrations order by version')));
 console.log('GURU_ACL',JSON.stringify(await readonlyQuery("select c.relname,c.relrowsecurity,c.relacl::text from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname like 'guru_%' and c.relkind='r' order by c.relname")));
 console.log('GURU_FUNCTION_ACL',JSON.stringify(await readonlyQuery("select p.proname,p.prosecdef,p.proconfig,p.proacl::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'guru_%' order by p.proname")));
 console.log('COUNTS',JSON.stringify(await readonlyQuery("select (select count(*) from public.guru_members) as members,(select count(*) from public.guru_profiles) as profiles,(select count(*) from public.guru_assignments) as assignments,(select count(*) from public.guru_documents) as documents,(select count(*) from public.guru_versions) as versions,(select count(*) from public.guru_audit) as audit,(select count(*) from public.guru_references) as registries")));
}
export async function apply(){
 await checkProject();const {runTest}=await import('./guru-rls-test.mjs');const tested=await runTest(),s=await source();
 if(digest(s)!==tested.hash)throw Error('Migrasi berubah setelah tes.');
 const ledger=await readonlyQuery('select version,name,statements from supabase_migrations.schema_migrations order by version');
 const expected=[['202612050001','ppdb_staging'],['202612060001','ppdb_closed_production'],['202612060002','edu_hub'],['202612060003','edu_curriculum'],['202612060004','edu_media']];
 if(!isDeepStrictEqual(ledger.filter(x=>!['202612070001','202612070002'].includes(x.version)).map(x=>[x.version,x.name]),expected))throw Error('Ledger awal tidak cocok.');
 const corrected=ledger.find(x=>x.version==='202612070002');
 if(corrected&&(corrected.name!=='guru_conflict'||!isDeepStrictEqual(corrected.statements,[await correctionSource()])))throw Error('Ledger koreksi berbeda.');
 const old=ledger.find(x=>x.version==='202612070001');
 if(old){if(old.name!=='guru'||!isDeepStrictEqual(old.statements,[s]))throw Error('Ledger Guru berbeda.');console.log('PASS migrasi identik sudah diterapkan; tidak diulang.');return;}
 const values=expected.map(([v,n])=>`(${quote(v)},${quote(n)})`).join(',');
 await sql(`begin;select pg_advisory_xact_lock(202612070001);lock table supabase_migrations.schema_migrations in exclusive mode;
 do $$ begin if exists((select version,name from supabase_migrations.schema_migrations) except (values ${values})) or exists((values ${values}) except (select version,name from supabase_migrations.schema_migrations)) then raise exception 'GURU_LEDGER';end if;end $$;
 ${s}
 insert into supabase_migrations.schema_migrations(version,name,statements) values('202612070001','guru',array[${quote(s)}]::text[]);commit;`);
 console.log('PASS migrasi + ledger atomik',JSON.stringify(tested));await audit();
}
export async function applyConflict(){
 await checkProject();const {runTest}=await import('./guru-rls-test.mjs');const tested=await runTest();
 const s=await correctionSource(),original=await source();
 if(digest(s)!==tested.correctionHash||digest(original)!==tested.hash)throw Error('Sumber berubah setelah tes.');
 const ledger=await readonlyQuery('select version,name,statements from supabase_migrations.schema_migrations order by version');
 const expected=[['202612050001','ppdb_staging'],['202612060001','ppdb_closed_production'],['202612060002','edu_hub'],['202612060003','edu_curriculum'],['202612060004','edu_media'],['202612070001','guru']];
 if(!isDeepStrictEqual(ledger.filter(x=>x.version!=='202612070002').map(x=>[x.version,x.name]),expected))throw Error('Ledger awal koreksi berbeda.');
 if(!isDeepStrictEqual(ledger.find(x=>x.version==='202612070001')?.statements,[original]))throw Error('Migrasi applied berubah.');
 const old=ledger.find(x=>x.version==='202612070002');
 if(old){if(old.name!=='guru_conflict'||!isDeepStrictEqual(old.statements,[s]))throw Error('Ledger koreksi berbeda.');console.log('PASS koreksi identik; tidak diulang.');return;}
 console.log('CORRECTION_STAGE ledger verified; applying guarded transaction');
 await sql(`begin;set local lock_timeout='5s';set local statement_timeout='30s';select pg_advisory_xact_lock(202612070002);lock table supabase_migrations.schema_migrations in exclusive mode;
 do $guru_ledger_guard$ begin if (select jsonb_agg(jsonb_build_object('version',version,'name',name,'statements',statements) order by version) from supabase_migrations.schema_migrations)<>${json(ledger)} then raise exception 'GURU_LEDGER';end if;end $guru_ledger_guard$;
 create temporary table guru_function_before on commit drop as select oid,proowner,proacl,proconfig,prosecdef from pg_proc where oid='public.guru_save_resource(text,uuid,integer,jsonb,uuid)'::regprocedure;
 ${s}
 do $$ begin if not exists(select 1 from pg_proc p join guru_function_before b on p.oid=b.oid where p.proowner=b.proowner and p.proacl is not distinct from b.proacl and p.proconfig=b.proconfig and p.prosecdef=b.prosecdef) then raise exception 'GURU_ACL';end if;end $$;
 insert into supabase_migrations.schema_migrations(version,name,statements) values('202612070002','guru_conflict',array[${quote(s)}]::text[]);commit;`);
 console.log('PASS koreksi + ledger atomik; signature/owner/ACL/security/search_path unchanged',JSON.stringify(tested));await audit();
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const action={apply,audit,conflict:applyConflict}[process.argv[2]];if(!action){console.error('Gunakan apply, conflict atau audit.');process.exitCode=1;}else action().catch(e=>{console.error('Operasi Guru gagal; '+(e.message.startsWith('Operasi database Guru gagal:')?e.message:'detail disembunyikan'));process.exitCode=1;});}
