// Trusted backend only. Never print private input, SQL, credentials or API bodies.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {randomUUID,createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {checkProject,querySQL,readonlyQuery} from './edu-db.mjs';
export const migrationPath='supabase/migrations/202612060004_edu_media.sql';
export const q=s=>"'"+s.replaceAll("'","''")+"'";
export const j=v=>q(JSON.stringify(v))+'::jsonb';
export const fixture=()=>({schema_version:1,guide:'Synthetic guide',cards:['a','b','c'].map(id=>({id,label:'Synthetic',text:'Synthetic',visual:'book',x:0,y:100,value:50})),activities:['a','b','c'].map(id=>({id,kind:'choice',prompt:'Synthetic',card_ids:['a'],options:[{label:'Yes',feedback:'Synthetic',correct:true},{label:'No',feedback:'Synthetic',correct:false}],target:1})),worksheet:['Synthetic','Synthetic','Synthetic']});
export const payload={title:'Synthetic private media test',objectives:'Synthetic objectives',grade:'1',theme:'akhlak',kind:'sumber-ajar',tools:'Synthetic tools',steps:'Synthetic steps',assessment:'Synthetic assessment',adaptation:'Synthetic adaptation',sources:'Synthetic evidence',author:'Synthetic author',license:'CC0-1.0'};
export function invalidMedia(){
 const out=[{},[],{...fixture(),extra:true},{...fixture(),schema_version:2},{...fixture(),guide:'x'.repeat(6001)},...['cards','activities','worksheet'].flatMap(k=>[0,2,k==='cards'?25:13].map(n=>({...fixture(),[k]:Array.from({length:n},(_,i)=>structuredClone(fixture()[k][i%3]))})))];
 const edit=f=>{const m=fixture();f(m);out.push(m);};
 for(const path of ['cards','activities']){edit(m=>m[path][0].extra=true);edit(m=>m[path][0].id='Bad ID');edit(m=>m[path][1].id=m[path][0].id);}
 for(const key of ['x','y','value'])for(const v of [-1,101,'1',null])edit(m=>m.cards[0][key]=v);
 edit(m=>m.cards[0].visual='url');edit(m=>m.cards[0].label='x'.repeat(2001));edit(m=>m.cards[0].text={url:'forbidden'});
 edit(m=>m.activities[0].kind='unknown');edit(m=>m.activities[0].target=101);
 for(const refs of [[],['missing'],['a','a'],[null]])edit(m=>m.activities[0].card_ids=refs);
 for(const n of [1,9])edit(m=>m.activities[0].options=Array.from({length:n},()=>m.activities[0].options[0]));
 edit(m=>m.activities[0].options[0].extra=true);edit(m=>m.activities[0].options[0].correct='true');edit(m=>m.activities[0].options[0].feedback='x'.repeat(2001));edit(m=>m.worksheet[0]=null);edit(m=>m.guide='bad\u0001');
 return out;
}
const digest=s=>createHash('sha256').update(s).digest('hex');
async function record(name,data){await mkdir('.vercel/audit',{recursive:true});await writeFile('.vercel/audit/edu-media-'+name+'.json',JSON.stringify({at:new Date().toISOString(),...data},null,2));}
export async function runTest(){
 await checkProject();const source=await readFile(migrationPath,'utf8');
 const schema='edu_media_test_'+Date.now(),ids=Array.from({length:5},()=>randomUUID()),[author,other,reviewer,publisher,plain]=ids;
 const transform=s=>s.replaceAll('public.',schema+'.').replaceAll('pg_catalog, public','pg_catalog, '+schema).replaceAll('pg_catalog,public','pg_catalog,'+schema).replaceAll("notify pgrst, 'reload schema';",'');
 let n=0;const a=c=>`do $$ begin if not coalesce((${c}),false) then raise exception 'TEST_FAILED_ASSERT_${++n}';end if;end $$;`;
 const deny=(s,code='22023')=>`do $$ begin begin ${s};raise exception 'TEST_FAILED_DENY_${++n}';exception when sqlstate '${code}' then null;end;end $$;`;
 const claim=(id,role='authenticated')=>`reset role;set local role ${role};select set_config('request.jwt.claim.sub',${q(id||'')},true);`;
 const id="current_setting('edu.media_id')::uuid",m=fixture(),save=(v=1,media=m)=>`${schema}.edu_save_media(${id},${v},${j(media)})`;
 const old=await readFile('supabase/migrations/202612060002_edu_hub.sql','utf8'),meta=await readFile('supabase/migrations/202612060003_edu_curriculum.sql','utf8');
 let sql=`begin;set local statement_timeout='60s';create schema ${schema};${transform(old)}${transform(meta)}${transform(source)}grant usage on schema ${schema} to anon,authenticated;
 insert into auth.users(id,email,email_confirmed_at) values ${ids.map(u=>`('${u}','media-${u}@example.invalid',now())`).join(',')};
 insert into ${schema}.edu_roles(user_id,role) values('${author}','edu_author'),('${other}','edu_author'),('${reviewer}','edu_reviewer'),('${publisher}','edu_publisher');
 select set_config('request.jwt.claim.sub','${author}',true);select ${schema}.edu_save(null,0,${j(payload)});select set_config('edu.media_id',(select id::text from ${schema}.edu_items),true);
 ${a(`(select media is null from ${schema}.edu_versions)`)}
 ${invalidMedia().map(m=>deny(`perform ${schema}.edu_validate_media(${j(m)})`)).join('\n')}
 select ${schema}.edu_validate_media(null);
 ${claim(author)}select ${save()};${deny(`perform ${save()}`,'40001')}
 ${a(`(${schema}.edu_workspace()->'items'->0->'media')=${j(m)}`)}
 select ${schema}.edu_save(${id},2,${j(payload)});
 reset role;select ${schema}.edu_save_curriculum(${id},3,${j(payload)},${schema}.edu_curriculum_default(),'Synthetic notes');
 reset role;${a(`(select bool_and(media=${j(m)}) from ${schema}.edu_versions where version between 2 and 4)`)}
 ${a(`(select count(*)=4 from ${schema}.edu_audit where action='save' and item_id=${id})`)}
 ${deny(`update ${schema}.edu_items set media=null`,'40001')}
 ${deny(`update ${schema}.edu_items set media=null,version=version+2`,'40001')}
 ${deny(`update ${schema}.edu_versions set media=null`,'42501')}${deny(`delete from ${schema}.edu_versions`,'42501')}
 ${deny(`insert into ${schema}.edu_versions(item_id,version,payload,author_id) values(${id},99,${j(payload)},'${author}')`,'40001')}
 ${a(`(select payload=${j(payload)} and version=4 and media=${j(m)} from ${schema}.edu_items)`)}
 `;
 for(const u of [other,reviewer,publisher,plain]) sql+=`${claim(u)}${deny(`perform ${save(4)}`,'42501')}${a(`jsonb_array_length(${schema}.edu_workspace()->'items')=0`)}${a(`(select count(*)=0 from ${schema}.edu_items)`)}${deny(`update ${schema}.edu_items set media=null`,'42501')}`;
 sql+=`${claim(null,'anon')}${deny(`perform ${save(4)}`,'42501')}${deny(`perform 1 from ${schema}.edu_items`,'42501')}${deny(`perform ${schema}.edu_workspace()`,'42501')}
 reset role;
 ${a(`(select proallargtypes::regtype[]::text not like '%jsonb,jsonb,jsonb%' from pg_proc where oid='${schema}.edu_catalog()'::regprocedure)`)}
 ${a(`not exists(select 1 from pg_proc p,unnest(p.proargnames) k where p.oid='${schema}.edu_catalog()'::regprocedure and k='media')`)}
 update ${schema}.edu_items set state='withdrawn';${claim(author)}${deny(`perform ${save(4)}`,'40001')}
 reset role;rollback;`;
 await querySQL(sql);
 const remaining=await readonlyQuery(`select exists(select 1 from pg_namespace where nspname='${schema}') or exists(select 1 from auth.users where id in (${ids.map(q).join(',')})) as leftover`);
 if(remaining[0].leftover)throw Error('Rollback failed');
 const result={hash:digest(source),assertions:n,rollback:true};await record('rollback',result);console.log('PASS media SQL rollback',JSON.stringify(result));return result;
}
const expected=[['202612050001','ppdb_staging'],['202612060001','ppdb_closed_production'],['202612060002','edu_hub'],['202612060003','edu_curriculum']];
export async function apply(){
 const tested=await runTest(),source=await readFile(migrationPath,'utf8');if(digest(source)!==tested.hash)throw Error('Source changed');
 // Check exact preceding ledger and exact statement source for an already applied migration.
 const ledger=await readonlyQuery('select version,name,statements from supabase_migrations.schema_migrations order by version');
 const existing=ledger.find(x=>x.version==='202612060004');
 if(!isDeepStrictEqual(ledger.filter(x=>x.version!=='202612060004').map(x=>[x.version,x.name]),expected))throw Error('Unexpected ledger');
 if(existing){if(existing.name!=='edu_media'||!isDeepStrictEqual(existing.statements,[source]))throw Error('Ledger source mismatch');console.log('PASS exact media migration already applied');return;}
 const ledgerCheck=expected.map(([v,name])=>`(${q(v)},${q(name)})`).join(',');
 await querySQL(`begin;select pg_advisory_xact_lock(202612060004);lock table supabase_migrations.schema_migrations in exclusive mode;
 do $$ begin if exists((select version,name from supabase_migrations.schema_migrations) except (values ${ledgerCheck})) or exists((values ${ledgerCheck}) except (select version,name from supabase_migrations.schema_migrations)) then raise exception 'EDU_LEDGER_CHANGED';end if;
 if exists(select 1 from public.edu_items where state<>'draft') or exists(select 1 from public.edu_catalog()) or exists(select 1 from public.admission_service_settings where registration_enabled) then raise exception 'EDU_PREFLIGHT_CHANGED';end if;end $$;
 ${source}insert into supabase_migrations.schema_migrations(version,name,statements) values('202612060004','edu_media',array[${q(source)}]::text[]);commit;`);
 await record('apply',{hash:tested.hash,applied:true});console.log('PASS exact ledger migration atomic apply');
}
export async function persist(){
 await checkProject();let input;try{input=JSON.parse(await readFile('.vercel/private/edu-media-input.json','utf8'));}catch{throw Error('Private input unreadable');}
 if(!Array.isArray(input)||input.length!==6||new Set(input.map(x=>x.id)).size!==6||input.some(x=>!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.test(x.id)||!Number.isInteger(x.expectedVersion)||x.expectedVersion<1||Object.keys(x).sort().join(',')!=='expectedVersion,id,media'))throw Error('Invalid private input envelope');
 const source=await readFile(migrationPath,'utf8');const ledger=await readonlyQuery("select statements from supabase_migrations.schema_migrations where version='202612060004' and name='edu_media'");if(!isDeepStrictEqual(ledger[0]?.statements,[source]))throw Error('Exact media migration required');
 const ids=input.map(x=>q(x.id)).join(',');
 // One transaction, all row locks before comparison. Repeated exact input is a no-op.
 let sql=`begin;select pg_advisory_xact_lock(202612060004);create temp table media_before on commit drop as select * from public.edu_items where id in (${ids});select id from public.edu_items where id in (${ids}) order by id for update;`;
 for(const x of input)sql+=`do $$ declare r public.edu_items%rowtype;begin select * into r from public.edu_items where id=${q(x.id)};if not found or r.state<>'draft' or r.reviewer_id is not null or r.reviewed_version is not null or not exists(select 1 from public.edu_roles where user_id=r.author_id and role='edu_author') then raise exception 'EDU_PREFLIGHT_CHANGED';end if;perform public.edu_validate_media(${j(x.media)});if r.media=${j(x.media)} and r.version=${x.expectedVersion+1} then return;end if;if r.version<>${x.expectedVersion} or r.media is not null then raise exception 'EDU_VERSION_CONFLICT';end if;perform set_config('request.jwt.claim.sub',r.author_id::text,true);end $$;
 set local role authenticated;select public.edu_save_media(${q(x.id)},${x.expectedVersion},${j(x.media)}) where exists(select 1 from public.edu_items where id=${q(x.id)} and version=${x.expectedVersion});reset role;`;
 sql+=`do $$ begin if (select count(*) from media_before)<>6 or exists(select 1 from public.edu_items i join media_before b using(id) where i.payload is distinct from b.payload or i.curriculum is distinct from b.curriculum or i.editorial_notes is distinct from b.editorial_notes or i.author_id<>b.author_id or i.state<>b.state) or exists(select 1 from public.edu_catalog()) or exists(select 1 from public.admission_service_settings where registration_enabled) then raise exception 'EDU_PERSIST_INVARIANT';end if;end $$;commit;`;
 await querySQL(sql);
 const result=await readonlyQuery(`select i.id,i.version,i.state,(select count(*) from public.edu_versions v where v.item_id=i.id and v.version=i.version and v.media=i.media and v.payload=i.payload and v.curriculum=i.curriculum and v.editorial_notes=i.editorial_notes) as snapshots,(select count(*) from public.edu_audit a where a.item_id=i.id and a.version=i.version and a.action='save' and a.actor_id=i.author_id) as saves from public.edu_items i where i.id in (${ids}) order by i.id`);
 if(result.length!==6||result.some(r=>r.version!==input.find(x=>x.id===r.id).expectedVersion+1||Number(r.snapshots)!==1||Number(r.saves)!==1))throw Error('Persistence verification failed');
 await record('persist',{result});console.log('PASS private media persisted',JSON.stringify(result));await safety();
}
export async function safety(){const status=await querySQL('select (select count(*) from public.edu_catalog()) as published,(select count(*) from public.edu_items where state=\'published\') as published_items,(select registration_enabled from public.admission_service_settings limit 1) as registration_enabled');if(Number(status[0].published)!==0||Number(status[0].published_items)!==0||status[0].registration_enabled!==false)throw Error('Safety invariant failed');console.log('SAFETY',JSON.stringify(status));}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const cmd=process.argv[2]||'test';const actions={test:runTest,apply,persist,verify:safety};(actions[cmd]||(()=>{throw Error('Unknown command');}))().catch(()=>{console.error('Media operation failed; private diagnostic withheld.');process.exitCode=1;});}
