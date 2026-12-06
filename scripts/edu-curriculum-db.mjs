// Trusted additive deployment + isolated transaction test; never logs secrets or payloads.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {randomUUID,createHash} from 'node:crypto';
import {querySQL,readonlyQuery,checkProject} from './edu-db.mjs';
import {defaultCurriculum} from '../edu/curriculum.js';
const file='supabase/migrations/202612060003_edu_curriculum.sql';
const quote=s=>"'"+s.replaceAll("'","''")+"'";
const json=o=>quote(JSON.stringify(o))+'::jsonb';
export async function runTest(){
 await checkProject();
 const source=await readFile(file,'utf8'), old=await readFile('supabase/migrations/202612060002_edu_hub.sql','utf8');
 const schema='edu_meta_test_'+Date.now(), ids=Array.from({length:3},()=>randomUUID()), [author,reviewer,publisher]=ids;
 let count=0;
 const a=c=>`do $$ begin if not coalesce((${c}),false) then raise exception 'TEST_FAILED_ASSERT_${++count}'; end if; end $$;`;
 const deny=(s,code='22023')=>`do $$ begin begin ${s}; raise exception 'TEST_FAILED_DENY_${++count}'; exception when sqlstate '${code}' then null; end; end $$;`;
 const claim=(id,role='authenticated')=>`reset role;set local role ${role};select set_config('request.jwt.claim.sub','${id||''}',true);`;
 const p={title:'Synthetic test only',objectives:'Synthetic objectives',grade:'1',theme:'akhlak',kind:'sumber-ajar',tools:'Synthetic tools',steps:'Synthetic steps',assessment:'Synthetic assessment',adaptation:'Synthetic adaptation',sources:'Synthetic source not real permission',author:'Synthetic identity',license:'CC0-1.0'};
 const c={...defaultCurriculum(),phase:'A',subject:'Literasi',context:'intrakurikuler',cp_status:'not-mapped',cp_reason:'Synthetic practice not mapped',rights_status:'verified',source_status:'verified'};
 const id="current_setting('edu.meta_id')::uuid";
 const save=(meta=c,version=1)=>`${schema}.edu_save_curriculum(${id},${version},${json(p)},${json(meta)},'Private synthetic evidence')`;
 const trans=(action,v=2)=>`${schema}.edu_transition(${id},${v},'${action}','Synthetic test note')`;
 const transform=s=>s.replaceAll('public.',schema+'.').replaceAll('pg_catalog, public','pg_catalog, '+schema).replaceAll('pg_catalog,public','pg_catalog,'+schema).replaceAll("notify pgrst, 'reload schema';",'');
 let sql=`begin;set local statement_timeout='45s';create schema ${schema};${transform(old)}${transform(source)}grant usage on schema ${schema} to anon,authenticated;
 insert into auth.users(id,email,email_confirmed_at) values ${ids.map(u=>`('${u}','edu-${u}@example.invalid',now())`).join(',')};
 insert into ${schema}.edu_roles values('${author}','edu_author',now()),('${reviewer}','edu_reviewer',now()),('${publisher}','edu_publisher',now());
 ${claim(author)} select ${schema}.edu_save(null,0,${json(p)});reset role;select set_config('edu.meta_id',(select id::text from ${schema}.edu_items),true);
 ${a(`(select curriculum->>'cp_status'='unverified' from ${schema}.edu_items)`)}
 ${claim(author)} ${deny(`perform ${trans('submit',1)}`)}
 ${deny(`perform ${save({...c,phase:'C'})}`)}
 ${deny(`perform ${save({...c,extra:1})}`)}
 ${deny(`perform ${save({...c,panca_cinta:['ilmu','ilmu']})}`)}
 ${deny(`perform ${save({...c,cp_status:'verified'})}`)}
 ${deny(`perform ${save({...c,cp_reason:''})}`)}
 select ${save()};${deny(`perform ${save()}`,'40001')}
 ${a(`(${schema}.edu_workspace()->'items'->0->>'editorial_notes')='Private synthetic evidence'`)}
 ${claim(null,'anon')} ${deny(`perform ${save()}`,'42501')}${deny(`perform 1 from ${schema}.edu_items`,'42501')}${a(`(select count(*)=0 from ${schema}.edu_catalog())`)}
 ${claim(reviewer)}${deny(`perform ${save()}`,'42501')}
 ${claim(author)} select ${trans('submit')};${deny(`perform ${trans('approve')}`,'42501')}
 ${claim(reviewer)} select ${trans('approve')};
 ${claim(publisher)} select ${trans('publish')};
 ${claim(null,'anon')}${a(`(select curriculum->>'subject'='Literasi' from ${schema}.edu_catalog())`)}${a(`not exists(select 1 from ${schema}.edu_catalog() r where to_jsonb(r)?'editorial_notes')`)}
 ${claim(publisher)}select ${trans('withdraw')};
 ${claim(author)}select ${save({...c,panca_cinta:['ilmu']},2)};
 ${a(`(select version=3 and reviewer_id is null and reviewed_version is null from ${schema}.edu_items)`)}
 select ${schema}.edu_save(${id},3,${json(p)});
 ${a(`(select curriculum->'panca_cinta'='["ilmu"]'::jsonb from ${schema}.edu_items)`)}
 reset role;${a(`(select curriculum->'panca_cinta'='[]'::jsonb from ${schema}.edu_versions where version=2)`)}${a(`(select editorial_notes='Private synthetic evidence' from ${schema}.edu_versions where version=4)`)}
 ${deny(`update ${schema}.edu_versions set curriculum='{}'`,'42501')}
 rollback;`;
 await querySQL(sql);
 const remaining=await readonlyQuery(`select exists(select 1 from pg_namespace where nspname='${schema}') as leftover`);
 if(remaining[0].leftover)throw Error('Rollback failed');
 console.log('PASS metadata SQL',count,'assertions; isolated schema + synthetic Auth rolled back.');
 return {hash:createHash('sha256').update(source).digest('hex'),count};
}
async function apply(){
 const tested=await runTest(),source=await readFile(file,'utf8');
 if(createHash('sha256').update(source).digest('hex')!==tested.hash)throw Error('Source changed');
 const ledger=await readonlyQuery('select version,name from supabase_migrations.schema_migrations order by version');
 if(JSON.stringify(ledger)!==JSON.stringify([{version:'202612050001',name:'ppdb_staging'},{version:'202612060001',name:'ppdb_closed_production'},{version:'202612060002',name:'edu_hub'}]))throw Error('Ledger unexpected');
 const backup=await readonlyQuery("select proname,pg_get_functiondef(p.oid) as definition from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname like 'edu_%'");
 await mkdir('.vercel/audit',{recursive:true});await writeFile('.vercel/audit/edu-before-curriculum.json',JSON.stringify({ledger,functions:backup},null,2));
 await querySQL(`begin;select pg_advisory_xact_lock(202612060003);do $$ begin if exists(select 1 from supabase_migrations.schema_migrations where version>='202612060003') or exists(select 1 from public.edu_items where state<>'draft') then raise exception 'EDU_PREFLIGHT_CHANGED';end if;end $$;${source}insert into supabase_migrations.schema_migrations(version,name,statements) values('202612060003','edu_curriculum',array[${quote(source)}]::text[]);commit;`);
 console.log('PASS additive migration + exact ledger applied atomically.');
 console.log(JSON.stringify(await querySQL("select (select count(*) from public.edu_catalog()) as published,(select count(*) from public.edu_items where state='draft' and curriculum->>'cp_status'='unverified') as unverified_drafts,(select registration_enabled from public.admission_service_settings limit 1) as registration_enabled")));
}
const cmd=process.argv[2];
(cmd==='apply'?apply():runTest()).catch(e=>{console.error(e.message);process.exitCode=1;});
