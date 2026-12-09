// Trusted Windows MIM profile only; never print credentials or private payloads.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {catalogue,profileFields,identityFields} from '../portal/guru/catalog.js';
import {source as originalSource,correctionSource,sql,readonlyQuery,checkProject,digest,json,quote,project} from './guru-db.mjs';
export const migrationPath='supabase/migrations/202612070003_guru_catalog.sql';
export const contract={catalogue,profileFields,identityFields};
export async function source(){const s=await readFile(migrationPath,'utf8');if(!s.includes(`select ${json(contract)}`))throw Error('Catalogue seed drift');return s;}
export async function membership(){const r=await readonlyQuery("select m.user_id,m.active,m.created_at,u.email from public.guru_members m join auth.users u on u.id=m.user_id order by m.user_id");if(r.length!==1||r[0].email!=='jrjoehero@gmail.com'||!r[0].active)throw Error('Real membership guard');return r;}
export async function counts(){return readonlyQuery("select (select count(*) from public.guru_members) members,(select count(*) from public.guru_profiles) profiles,(select count(*) from public.guru_assignments) assignments,(select count(*) from public.guru_documents) documents,(select count(*) from public.guru_versions) versions,(select count(*) from public.guru_audit) audit,(select count(*) from public.guru_references) registries,(select count(*) from supabase_migrations.schema_migrations) ledger");}
export async function generate(){
 const old=await originalSource(),correction=await correctionSource();
 const legacy=old.split('\n').find(l=>l.startsWith('create function public.guru_validate(')).replace('public.guru_validate(','public.guru_validate_legacy(');
 const save=correction.split('\n').find(l=>l.startsWith('create or replace function public.guru_save_resource(')).replace("snap:=jsonb_build_object", "snap:=jsonb_build_object").replace("end if;if p_id is not null", "if p_payload ? 'template_id' then snap:=jsonb_set(snap,'{template}',public.guru_catalog_descriptor(p_payload->>'template_id')||jsonb_build_object('status','draft','format','guru-catalog-v1'));end if;end if;if p_id is not null");
 const helpers=await readFile('scripts/guru-catalog-functions.sql','utf8');
 const s=`-- Additive frozen catalogue v1; existing signatures/ACL/RLS and legacy saves preserved.\ncreate function public.guru_catalog_contract() returns jsonb language sql immutable set search_path=pg_catalog, public as $catalog$ select ${json(contract)} $catalog$;\n${legacy}\n${helpers}\n${save}\nrevoke all on function public.guru_catalog_contract(),public.guru_catalog_descriptor(text),public.guru_validate_legacy(text,jsonb),public.guru_catalog_cell(jsonb,jsonb),public.guru_catalog_object(jsonb,jsonb,boolean),public.guru_catalog_bytes(jsonb) from public,anon,authenticated,service_role;\nnotify pgrst, 'reload schema';\n`;
 await writeFile(migrationPath,s);console.log('GENERATED',JSON.stringify({hash:digest(s),templates:catalogue.length}));
}
export async function apply(){
 await checkProject();const before=await membership(),baselineCounts=await counts();
 const {runTest}=await import('./guru-rls-test.mjs');await runTest();
 const {runTest:catalogTest}=await import('./guru-catalog-sql-test.mjs');const tested=await catalogTest();const s=await source();if(digest(s)!==tested.hash)throw Error('Hash drift');
 const ledger=await readonlyQuery('select version,name,statements from supabase_migrations.schema_migrations order by version');
 const expected=['202612050001','202612060001','202612060002','202612060003','202612060004','202612070001','202612070002'];
 if(!isDeepStrictEqual(ledger.filter(x=>x.version!=='202612070003').map(x=>x.version),expected))throw Error('Ledger unexpected');
 for(const entry of ledger.filter(x=>x.version!=='202612070003')){const names={202612050001:'ppdb_staging',202612060001:'ppdb_closed_production',202612060002:'edu_hub',202612060003:'edu_curriculum',202612060004:'edu_media',202612070001:'guru',202612070002:'guru_conflict'};const local=await readFile(`supabase/migrations/${entry.version}_${names[entry.version]}.sql`,'utf8');if(entry.name!==names[entry.version]||(entry.version==='202612050001'?digest(JSON.stringify(entry.statements))!=='1f73cb909fb6dc0d2ce787763be10e9acc59c4b5698d529ae30b60b569d4c2c5':entry.version==='202612060001'?!isDeepStrictEqual(entry.statements,[]):!isDeepStrictEqual(entry.statements,[local])))throw Error('Historical ledger hash mismatch');}
 const existing=ledger.find(x=>x.version==='202612070003');if(existing){if(existing.name!=='guru_catalog'||!isDeepStrictEqual(existing.statements,[s]))throw Error('Applied drift');}
 else await sql(`begin;set local lock_timeout='5s';set local statement_timeout='30s';select pg_advisory_xact_lock(202612070003);lock table supabase_migrations.schema_migrations in exclusive mode;
 do $guard$ begin if (select jsonb_agg(jsonb_build_object('version',version,'name',name,'statements',statements) order by version) from supabase_migrations.schema_migrations)<>${json(ledger)} then raise exception 'GURU_LEDGER';end if;end $guard$;
 create temporary table guru_acl_before on commit drop as select oid,proowner,proacl,proconfig,prosecdef from pg_proc where oid in ('public.guru_validate(text,jsonb)'::regprocedure,'public.guru_save_resource(text,uuid,integer,jsonb,uuid)'::regprocedure);
 ${s}
 do $guard$ begin if (select count(*) from pg_proc p join guru_acl_before b on p.oid=b.oid where p.proowner=b.proowner and p.proacl is not distinct from b.proacl and p.proconfig=b.proconfig and p.prosecdef=b.prosecdef)<>2 then raise exception 'GURU_ACL';end if;end $guard$;
 insert into supabase_migrations.schema_migrations(version,name,statements) values('202612070003','guru_catalog',array[${quote(s)}]);commit;`);
 if(!isDeepStrictEqual(before,await membership()))throw Error('Membership changed');console.log('APPLIED',JSON.stringify({project,hash:digest(s),before:baselineCounts,after:await counts(),membershipUnchanged:true}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const action={generate,apply,audit:async()=>{await checkProject();await membership();console.log('COUNTS',JSON.stringify(await counts()));}}[process.argv[2]];if(!action)throw Error('Use generate/apply/audit');action().catch(e=>{console.error('CATALOG_FAILED',e.message);process.exitCode=1;});}
