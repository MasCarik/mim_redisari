// Real PostgreSQL: isolated schema, synthetic Auth identities, ALWAYS ROLLBACK.
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {querySQL,checkProject,migrationPath,readonlyQuery} from './edu-db.mjs';
export async function runTest(){
 await checkProject();
 const source=await readFile(migrationPath,'utf8');
 const schema='edu_test_'+Date.now();
 const ids=Array.from({length:6},()=>randomUUID());
 const [author,reviewer,publisher,other,unconfirmed,legacy]=ids;
 const item=randomUUID();
 let assertions=0;
 const a=(condition)=>{const n=++assertions;return `do $$ begin if not coalesce((${condition}),false) then raise exception 'TEST_FAILED_ASSERT_${n}'; end if; end $$;`;};
 const deny=(statement,codes=['42501'])=>{const n=++assertions;return `do $$ begin begin ${statement}; raise exception 'TEST_FAILED_DENY_${n}'; exception when sqlstate '${codes[0]}' ${codes.slice(1).map(c=>`or sqlstate '${c}'`).join(' ')} then null; end; end $$;`;};
 const claim=(id,role='authenticated')=>`reset role; set local role ${role}; select set_config('request.jwt.claim.sub','${id||''}',true);`;
 const base={title:'Materi sintetis pengujian',objectives:'Tujuan sintetis',grade:'1',theme:'akhlak',kind:'sumber-ajar',tools:'Alat sintetis',steps:'Langkah sintetis',assessment:'Asesmen sintetis',adaptation:'Adaptasi sintetis',sources:'Bukti sintetis bukan izin nyata',author:'Penulis sintetis',license:'CC0-1.0'};
 const literal=p=>`'${JSON.stringify(p).replaceAll("'","''")}'::jsonb`;
 const save=(p=base,id='null',v=0)=>`${schema}.edu_save(${id},${v},${literal(p)})`;
 const iid=`'${item}'::uuid`;
 const trans=(act,v=1,note='Catatan sintetis')=>`${schema}.edu_transition(${iid},${v},'${act}','${note}')`;
 const cat=`(select count(*) from ${schema}.edu_catalog())`;
 const count=`(select count(*) from ${schema}.edu_items)`;
 const migration=source.replaceAll('public.',schema+'.').replaceAll('pg_catalog, public','pg_catalog, '+schema).replace("notify pgrst, 'reload schema';",'');
 let q=`begin; set local statement_timeout='45s'; create schema ${schema}; ${migration}
 grant usage on schema ${schema} to anon,authenticated;
 insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values ${ids.map((id,i)=>`('${id}','edu-${id}@example.invalid',${i===4?'null':'now()'},'{"role":"admin"}')`).join(',')};
 insert into ${schema}.edu_roles(user_id,role) values ('${author}','edu_author'),('${author}','edu_reviewer'),('${author}','edu_publisher'),('${reviewer}','edu_reviewer'),('${publisher}','edu_publisher'),('${unconfirmed}','edu_author');
 create table ${schema}.legacy_roles(user_id uuid,role text);
 insert into ${schema}.legacy_roles(user_id,role) values('${legacy}','admin');
 ${claim(author)}
 select ${save()}; reset role;
 -- Capture generated ID without exposing payload outside this transaction.
 select set_config('edu.test_id',(select id::text from ${schema}.edu_items),true);
 `;
 // Use transaction setting so no direct writes bypass the immutable snapshot FK.
 const dyn=`current_setting('edu.test_id')::uuid`;
 q+=`${claim(author)} ${a(count+'=1')}
 ${deny(`insert into ${schema}.edu_roles(user_id,role) values('${other}','edu_author')`)}
 ${deny(`update ${schema}.edu_items set state='published'`)}
 ${deny(`perform ${save(base,dyn,0)}`,['40001'])}
 ${deny(`perform ${trans('approve')}`)}
 ${deny(`perform ${trans('publish')}`)}
 ${deny(`perform ${schema}.edu_validate(${literal(base)},true)`)}
 ${deny(`perform ${save({...base,extra:'bad'})}`,['22023'])}
 ${deny(`perform ${save({...base,tools:[]})}`,['22023'])}
 ${deny(`perform ${save({...base,grade:'7'})}`,['22023'])}
 ${deny(`perform ${save({...base,theme:'invalid'})}`,['22023'])}
 ${deny(`perform ${save({...base,kind:'invalid'})}`,['22023'])}
 ${deny(`perform ${save({...base,license:'invented'})}`,['22023'])}
 ${deny(`perform ${save({...base,title:'x'.repeat(181)})}`,['22023'])}
 ${deny(`perform ${save({...base,tools:'x'.repeat(10001)})}`,['22023'])}
 ${deny(`perform ${save({...base,tools:'bad\u0001'})}`,['22023'])}
 ${deny(`perform ${save(Object.fromEntries(Object.entries(base).filter(([k])=>k!=='author')))}`,['22023'])}
 ${deny(`perform ${save({...base,title:' '})}`,['22023'])}
 ${claim(other)} ${a(count+'=0')} ${a(`jsonb_array_length(${schema}.edu_workspace()->'items')=0`)}
 ${deny(`perform ${save()}`)} ${deny(`perform ${save(base,dyn,1)}`)}
 ${claim(legacy)} ${a(count+'=0')} ${a(`jsonb_array_length(${schema}.edu_workspace()->'roles')=0`)} ${deny(`perform ${save()}`)}
 ${claim(unconfirmed)} ${a(count+'=0')} ${deny(`perform ${save()}`)} ${deny(`perform ${schema}.edu_workspace()`)}
 ${claim(null,'anon')} ${a(cat+'=0')} ${deny(`perform 1 from ${schema}.edu_items`)} ${deny(`perform ${save()}`)} ${deny(`perform ${trans('submit')}`)} ${deny(`perform ${schema}.edu_workspace()`)}
 ${claim(reviewer)} ${a(count+'=0')}
 ${claim(publisher)} ${a(count+'=0')} ${a(`jsonb_array_length(${schema}.edu_workspace()->'items')=0`)} ${deny(`perform ${trans('publish')}`)}
 ${claim(author)} select ${trans('submit')}; ${deny(`perform ${trans('submit')}`)} ${deny(`perform ${trans('approve')}`)} ${deny(`perform ${save(base,dyn,1)}`,['40001'])}
 ${claim(publisher)} ${a(count+'=0')} ${deny(`perform ${trans('publish')}`)}
 ${claim(reviewer)} ${a(count+'=1')} select ${trans('approve')}; ${deny(`perform ${trans('approve')}`)}
 ${claim(publisher)} ${a(count+'=1')} select ${trans('publish')}; ${deny(`perform ${trans('publish')}`)}
 ${claim(null,'anon')} ${a(cat+'=1')} ${a(`(select array_agg(key order by key)=array['id','payload','published_at','version'] from jsonb_object_keys((select to_jsonb(c) from ${schema}.edu_catalog() c)) key)`)}
 ${claim(author)} ${deny(`perform ${trans('withdraw',1,'bad')}`,['22023'])}
 ${claim(publisher)} select ${trans('withdraw')};
 ${claim(null,'anon')} ${a(cat+'=0')}
 ${claim(author)} ${a(`(select version=1 and reviewed_version is null and reviewer_id is null from ${schema}.edu_items)`)}
 select ${save({...base,objectives:'Tujuan versi kedua'},dyn,1)};
 ${a(`(select version=2 and reviewed_version is null from ${schema}.edu_items)`)}
 ${deny(`perform ${trans('submit',1)}`,['40001'])} select ${trans('submit',2)};
 ${claim(reviewer)} select ${trans('approve',2)};
 ${claim(author)} select ${trans('withdraw',2)};
 ${claim(publisher)} ${deny(`perform ${trans('publish',2)}`)}
 ${claim(author)} select ${save({...base,author:'',license:''},dyn,2)};
 ${deny(`perform ${trans('submit',3)}`,['22023'])}
 select ${save({...base,objectives:'...'},dyn,3)};
 ${deny(`perform ${trans('submit',4)}`,['22023'])}
 ${deny(`perform 1 from ${schema}.edu_versions`)} ${deny(`perform 1 from ${schema}.edu_audit`)} ${deny(`perform 1 from ${schema}.edu_role_audit`)}
 reset role;
 ${a(`(select count(*)=4 from ${schema}.edu_versions)`)}
 ${a(`(select count(*)=11 from ${schema}.edu_audit)`)}
 ${a(`not exists(select 1 from ${schema}.edu_audit where actor_role not in ('edu_author','edu_reviewer','edu_publisher') or version<1)`)}
 ${a(`(select payload->>'objectives'='Tujuan sintetis' from ${schema}.edu_versions where version=1)`)}
 ${deny(`update ${schema}.edu_versions set payload='{}'`)}
 ${deny(`delete from ${schema}.edu_audit`)}
 ${claim(unconfirmed)} ${deny(`perform ${trans('submit',4)}`)}
 reset role; rollback;`;
 q=q.replaceAll(iid,dyn);
 await querySQL(q);
 const remaining=await readonlyQuery(`select exists(select 1 from pg_namespace where nspname='${schema}') as schema_exists,exists(select 1 from auth.users where id='${author}') as user_exists`);
 if(remaining[0].schema_exists||remaining[0].user_exists)throw Error('Rollback fixture gagal.');
 const hash=createHash('sha256').update(source).digest('hex');
 console.log(`PASS Edu PostgreSQL: ${assertions} assertions; isolated schema/Auth/legacy fixture rolled back; SHA256 ${hash}`);
 return {hash,assertions};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)runTest().catch(e=>{console.error(e.message);process.exitCode=1;});
