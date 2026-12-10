// Integration test against real PostgreSQL, isolated schema, all changes ROLLBACK.
// No public tables, settings, SMTP, API keys or real user records are changed.
import {readFile} from 'node:fs/promises';
import {management} from './ppdb-audit.mjs';
const schema = 'ppdb_test_' + Date.now();
const ids = ['10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000004'];
let sql=await readFile('supabase/migrations/202612050001_ppdb_staging.sql','utf8');
sql=sql.slice(sql.indexOf('create table'),sql.indexOf('-- Private document bucket')).replaceAll('public.',schema+'.');
const yearRound = process.argv.includes('--year-round');
if (yearRound) sql = sql.replace('closes_at timestamptz not null', 'closes_at timestamptz').replaceAll('now() between opens_at and closes_at', 'now() >= opens_at and (closes_at is null or now() <= closes_at)');
const claim = id => `set local role authenticated; select set_config('request.jwt.claim.sub','${id}',true);`;
const assert = (condition,label) => `do $$ begin if not (${condition}) then raise exception 'TEST FAILED: ${label}'; end if; end $$;`;
const deny = (statement,label) => `do $$ begin begin ${statement}; raise exception 'TEST FAILED: ${label}'; exception when others then if SQLERRM like 'TEST FAILED:%' then raise; end if; end; end $$;`;
const app = `(select id from ${schema}.admission_applications limit 1)`;
const period='20000000-0000-4000-8000-000000000001';
const payload=JSON.stringify({applicant_name:'Siswa Sintetis',birth_date:'2020-01-01',parent_name:'Wali Sintetis',phone:'08000000000',address:'Alamat pengujian sintetis',previous_school:'',privacy_version:'staging-1',consent:true});
const query=`begin;
create schema ${schema};
${sql}
grant usage on schema ${schema} to authenticated, anon;
insert into auth.users(id,email,email_confirmed_at) values ${ids.map((id,i)=>`('${id}','ppdb-transaction-${i}@example.invalid',now())`).join(',')};
insert into ${schema}.admission_roles values ('${ids[2]}','operator'),('${ids[3]}','admin');
insert into ${schema}.admission_periods(id,title,opens_at,closes_at,enabled) values ('${period}','UJI TRANSAKSI BUKAN JADWAL RESMI',now()-interval '1 hour',${yearRound ? 'null' : "now()+interval '1 hour'"},true);
${claim(ids[0])}
select ${schema}.admission_save(null,'${period}','${payload}'::jsonb,0);
${assert(`(select count(*)=1 from ${schema}.admission_applications)`,'owner reads own draft')}
${deny(`insert into ${schema}.admission_roles values ('${ids[0]}','admin')`,'guardian cannot promote self')}
${deny(`update ${schema}.admission_applications set status='accepted'`,'direct writes denied')}
${claim(ids[1])}
${assert(`(select count(*)=0 from ${schema}.admission_applications)`,'other guardian cannot read')}
reset role;
select set_config('ppdb.test_application',(select id::text from ${schema}.admission_applications),true);
${claim(ids[1])}
${deny(`perform ${schema}.admission_transition(current_setting('ppdb.test_application')::uuid,'submitted','',1)`,'other guardian cannot submit')}
${claim(ids[2])}
${assert(`(select count(*)=0 from ${schema}.admission_applications)`,'operator cannot read draft')}
${claim(ids[0])}
select ${schema}.admission_transition(${app},'submitted','',1);
${deny(`perform ${schema}.admission_transition(${app},'verification','',2)`,'guardian cannot verify')}
${claim(ids[2])}
${assert(`(select count(*)=1 from ${schema}.admission_applications)`,'operator sees submitted')}
select ${schema}.admission_transition(${app},'verification','',2);
${deny(`perform ${schema}.admission_transition(${app},'accepted','',3)`,'operator cannot accept')}
${deny(`perform ${schema}.admission_transition(${app},'revision','x',3)`,'revision requires meaningful note')}
select ${schema}.admission_transition(${app},'revision','Perbaiki alamat sintetis',3);
${claim(ids[0])}
${deny(`perform ${schema}.admission_save(${app},'${period}','${payload}'::jsonb,1)`,'stale update denied')}
select ${schema}.admission_save(${app},'${period}','${payload}'::jsonb,4);
select ${schema}.admission_transition(${app},'submitted','',5);
${claim(ids[2])}
select ${schema}.admission_transition(${app},'verification','',6);
${claim(ids[3])}
select ${schema}.admission_transition(${app},'accepted','',7);
${assert(`(select status='accepted' and registration_number is not null and version=8 from ${schema}.admission_applications)`,'admin decision and version')}
${assert(`(select count(*)=8 from ${schema}.admission_audit)`,'audit trail complete')}
${claim(ids[1])}
${assert(`(select count(*)=0 from ${schema}.admission_audit)`,'audit isolated from other guardian')}
rollback;`;
try {
 await management('projects/tlouagpcnbqatvliwhwb/database/query',{method:'POST',body:{query}});
 console.log('PASS: 14 assertions PostgreSQL/RLS + guardian/operator/admin workflow; isolated schema and synthetic users rolled back. This is NOT an HTTP Auth/email E2E test.');
} catch(e) { console.error(e.message); process.exitCode=1; }
