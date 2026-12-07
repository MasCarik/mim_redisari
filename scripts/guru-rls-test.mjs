// Real SQL, isolated schema, exact synthetic Auth identities, ALWAYS ROLLBACK.
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {source,correctionSource,sql,checkProject,readonlyQuery,digest,json,quote} from './guru-db.mjs';
export const profile={name:'Synthetic teacher',number:'',school:'Synthetic school'};
export const assignment=profile_id=>({profile_id,year:'2026/2027',semester:'1',grade:'1',subject:'Synthetic',group:'',label:''});
export const document=kind=>({kind,title:'Synthetic private document',date:'',objectives:'',steps:'',assessment:'',actual:'',findings:'',followup:'',reflection:'',cp:'',kbc:''});
export async function runTest(){
 await checkProject();const original=await source(),correction=await correctionSource(),schema='guru_test_'+Date.now();
 const ids=Array.from({length:6},()=>randomUUID()),[one,two,plain,revoked,unconfirmed,manager]=ids;
 const migration=(original+'\n'+correction).replaceAll('public.',schema+'.').replaceAll('pg_catalog, public','pg_catalog, '+schema).replaceAll("n.nspname='public'",`n.nspname='${schema}'`).replaceAll("notify pgrst, 'reload schema';",'');
 let n=0;
 const a=c=>`do $$ begin if not coalesce((${c}),false) then raise exception 'TEST_FAILED_ASSERT_${++n}';end if;end $$;`;
 const deny=(s,code='42501')=>`do $$ begin begin ${s};raise exception 'TEST_FAILED_DENY_${++n}';exception when sqlstate '${code}' then null;end;end $$;`;
 const claim=(id,role='authenticated')=>`reset role;set local role ${role};select set_config('request.jwt.claim.sub',${quote(id||'')},true);`;
 const ref=k=>`current_setting('guru.test_${k}')::uuid`;
 const capture=(k,expr)=>`select set_config('guru.test_${k}',(${expr})::text,true);`;
 const saveP=(p=profile,id='null',v=0)=>`${schema}.guru_save_profile(${id},${v},${json(p)})`;
 const saveA=(p,id='null',v=0)=>`${schema}.guru_save_assignment(${id},${v},${p})`;
 const ap=`jsonb_build_object('profile_id',${ref('p')}::text,'year','','semester','','grade','','subject','','group','','label','')`;
 const saveD=(p=document('perencanaan'),id='null',v=0,ass=ref('a'))=>`${schema}.guru_save_document(${id},${v},${ass},${json(p)})`;
 let q=`begin;set local statement_timeout='60s';create schema ${schema};${migration}grant usage on schema ${schema} to anon,authenticated;
 insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values ${ids.map(u=>`(${quote(u)},${quote('guru-'+u+'@example.invalid')},${u===unconfirmed?'null':'now()'},'{"role":"admin","guru_member":true,"accessmanager":true}')`).join(',')};
 insert into ${schema}.guru_members(user_id,active) values ${[one,two,unconfirmed].map(u=>`(${quote(u)},true)`).join(',')},(${quote(revoked)},false);
 create table ${schema}.legacy_roles(user_id uuid,role text);insert into ${schema}.legacy_roles values(${quote(manager)},'accessmanager');
 ${claim(one)}${capture('p',saveP())}${capture('a',saveA(ap))}${capture('d',saveD())}
 ${a(`(${schema}.guru_workspace()->>'member')::boolean`)}
 ${a(`(select version=1 and status='draft' from ${schema}.guru_documents)`)}
 ${deny(`perform ${saveP(profile,ref('p'),0)}`,'PT409')}
 select ${saveP({...profile,name:'Version two'},ref('p'),1)};
 ${deny(`perform ${saveA(ap,ref('a'),0)}`,'PT409')}
 select ${saveA(ap,ref('a'),1)};
 ${deny(`perform ${saveD(document('jurnal'),ref('d'),0)}`,'PT409')}
 select ${saveD(document('jurnal'),ref('d'),1)};
 ${a(`jsonb_array_length(${schema}.guru_history(${ref('d')}))=2`)}
 ${a(`(${schema}.guru_history(${ref('d')})->0->'snapshot'->'profile'->'payload'->>'name')='Synthetic teacher'`)}
 ${a(`(${schema}.guru_history(${ref('d')})->1->'snapshot'->'profile'->>'version')='2'`)}
 ${a(`(${schema}.guru_history(${ref('d')})->0->'snapshot'->'references'->'payload'->'sources'->1->>'nomor') is null`)}
 ${a(`(select count(*)=6 from ${schema}.guru_audit)`)}
 `;
 for(const kind of ['asesmen','refleksi'])q+=`select ${saveD(document(kind))};`;
 for(const type of ['profiles','assignments','documents','versions','audit','members','references']){
 q+=deny(`delete from ${schema}.guru_${type}`)+deny(`update ${schema}.guru_${type} set created_at=now()`)+deny(`truncate ${schema}.guru_${type}`);
 }
 q+=deny(`insert into ${schema}.guru_members(user_id,active) values(${quote(plain)},true)`);
 q+=deny(`perform ${schema}.guru_save_resource('profile',null,0,${json(profile)})`);
 for(const p of [{...profile,owner_id:one},{...profile,name:null},{...profile,name:[]},{...profile,school:'x'.repeat(201)},{name:'x',number:''},[]])q+=deny(`perform ${saveP(p)}`,'22023');
 for(const p of [{...document('perencanaan'),title:' '},{...document('invalid')},{...document('jurnal'),status:'published'},{...document('jurnal'),students:[]},{...document('jurnal'),cp:5},{...document('jurnal'),steps:'x'.repeat(8001)},{...document('jurnal'),actual:'bad\u0001'}])q+=deny(`perform ${saveD(p)}`,'22023');
 q+=deny(`perform ${saveA(json(assignment('bad')))}`,'22023');
 q+=`${claim(two)}${a(`jsonb_array_length(${schema}.guru_workspace()->'documents')=0`)}${deny(`perform ${schema}.guru_history(${ref('d')})`)}${deny(`perform ${saveD(document('jurnal'),ref('d'),2)}`)}${deny(`perform ${saveA(ap)}`)}${deny(`perform ${saveD()}`)}${deny(`perform ${saveP(profile,ref('p'),2)}`)}${capture('p2',saveP())}
 ${claim(one)}${deny(`perform ${saveA(`jsonb_set(${ap},'{profile_id}',to_jsonb(${ref('p2')}::text))`)}`)}
 reset role;
 ${deny(`update ${schema}.guru_versions set payload='{}'`)}${deny(`delete from ${schema}.guru_versions`)}${deny(`delete from ${schema}.guru_audit`)}${deny(`update ${schema}.guru_references set payload='{}'`)}
 ${a(`(select count(*)=4 from ${schema}.guru_versions)`)}
 ${a(`(select bool_and(snapshot->'references'->>'version'='1') from ${schema}.guru_versions)`)}
 insert into ${schema}.guru_references(version,sha256,payload) select 2,sha256,payload||'{"synthetic_revision":true}'::jsonb from ${schema}.guru_references where version=1;
 ${claim(one)}select ${saveD(document('refleksi'),ref('d'),2)};
 ${a(`(${schema}.guru_history(${ref('d')})->0->'snapshot'->'references'->>'version')='1'`)}
 ${a(`(${schema}.guru_history(${ref('d')})->2->'snapshot'->'references'->>'version')='2'`)}
 reset role;update ${schema}.guru_members set active=false where user_id=${quote(one)};
 `;
 for(const u of [one,plain,revoked,manager]){
 q+=`${claim(u)}${a(`(${schema}.guru_workspace()->>'member')='false'`)}${a(`jsonb_array_length(${schema}.guru_workspace()->'documents')=0`)}${deny(`perform ${saveP()}`)}${deny(`perform ${schema}.guru_history(${ref('d')})`)} `;
 for(const t of ['profiles','assignments','documents','versions','audit'])q+=a(`(select count(*)=0 from ${schema}.guru_${t})`);
 }
 q+=`${claim(unconfirmed)}${deny(`perform ${schema}.guru_workspace()`)}${deny(`perform ${saveP()}`)}${a(`(select count(*)=0 from ${schema}.guru_documents)`)}
 ${claim(null,'anon')}${deny(`perform ${schema}.guru_workspace()`)}${deny(`perform ${saveP()}`)}${deny(`perform 1 from ${schema}.guru_documents`)}
 reset role;${a(`not exists(select 1 from pg_proc p join pg_namespace ns on ns.oid=p.pronamespace where ns.nspname='${schema}' and p.proname like 'guru_%' and p.proconfig is null)`)}rollback;`;
 await sql(q);
 const remaining=await readonlyQuery(`select exists(select 1 from pg_namespace where nspname=${quote(schema)}) or exists(select 1 from auth.users where id in (${ids.map(quote).join(',')})) as leftover`);
 if(remaining[0].leftover)throw Error('Rollback fixture tidak lengkap.');
 const result={assertions:n,hash:digest(original),correctionHash:digest(correction),rollback:true};console.log('PASS Guru PostgreSQL',JSON.stringify(result));return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)runTest().catch(()=>{console.error('Tes SQL Guru gagal; detail privat disembunyikan.');process.exitCode=1;});
