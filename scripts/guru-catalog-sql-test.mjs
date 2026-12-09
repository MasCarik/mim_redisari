import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {catalogue,createTemplate,computeTotals,validateTemplate,profileFields} from '../portal/guru/catalog.js';
import {source,membership} from './guru-catalog-db.mjs';
import {source as original,correctionSource,sql,json,quote,digest,readonlyQuery,checkProject} from './guru-db.mjs';
export function cases(){
 const tests=[];const add=(p,valid)=>tests.push({p:structuredClone(p),valid});
 for(const d of catalogue)for(let grade=1;grade<=6;grade++){
 const p=createTemplate(d.id,{grade:String(grade)});add(p,true);
 if(grade!==1)continue;
 for(const t of d.tables){const r=Object.fromEntries(t.columns.map(c=>[c.key,c.type==='number'&&!c.computed?'2':'']));const populated=structuredClone(p);populated.tables[t.key]=[r];if(t.printOnly){add(populated,false);continue;}const calculated=computeTotals(populated);add(calculated,true);
 for(const c of t.columns){for(const value of [null,2,{},'x'.repeat(c.maxLength+1),...(c.type==='number'?['01','-1','1e2','1000001','0.001',...(c.integer?['1.2']:[])]:[])]){const bad=structuredClone(calculated);bad.tables[t.key][0][c.key]=value;add(bad,false);}}
 const extra=structuredClone(calculated);extra.tables[t.key][0].student='forbidden';add(extra,false);
 const many=structuredClone(calculated);many.tables[t.key]=Array.from({length:61},()=>r);add(many,false);
 }
 for(const path of ['identity','values','tables']){const bad=structuredClone(p);bad[path].unknown='';add(bad,false);const bad2=structuredClone(p);bad2[path]=[];add(bad2,false);}
 for(const [key,value] of [['template_version','1'],['template_version',2],['kind','bad'],['title','\u00a0'],['title','bad\u0085'],['title','bad\u202e'],['template_id','unknown'],['owner_id','fake']])add({...p,[key]:value},false);
 const phase=structuredClone(p);phase.identity.phase='C';add(phase,false);
 const missing=structuredClone(p);delete missing.identity.name;add(missing,false);
 }
 const p=createTemplate('prota');p.tables.units=[{unit:'',objective:'',semester1:'2',semester2:'3',total:'4'}];add(p,false);p.tables.units[0].total='5';add(structuredClone(p),true);p.tables.units[0].semester1='';add(structuredClone(p),false);p.tables.units[0].total='';add(p,true);
 const diff=createTemplate('minggu-efektif');diff.tables.months=[{month:'',scheduled:'1',excluded:'2',effective:''}];add(diff,false);
 for(const t of tests){let ok=true;try{validateTemplate(t.p);}catch{ok=false;}if(ok!==t.valid)throw Error('Local test expectation drift');}return tests;
}
export async function runTest(){
 await checkProject();const before=await membership(),s=await source(),schema='guru_catalog_test_'+Date.now(),ids=[randomUUID(),randomUUID()];let n=0;
 const a=c=>`do $$ begin if not coalesce((${c}),false) then raise exception 'TEST_FAILED_CAT_${++n}';end if;end $$;`;
 const deny=(statement,code='22023')=>`do $$ begin begin ${statement};raise exception 'TEST_FAILED_CAT_${++n}';exception when sqlstate '${code}' then null;end;end $$;`;
 const transform=x=>x.replaceAll('public.',schema+'.').replaceAll('pg_catalog, public','pg_catalog, '+schema).replaceAll("n.nspname='public'",`n.nspname='${schema}'`).replaceAll("notify pgrst, 'reload schema';",'');
 let q=`begin;set local statement_timeout='90s';create schema ${schema};${transform(await original()+'\n'+await correctionSource()+'\n'+s)}grant usage on schema ${schema} to authenticated,anon;`;
 for(const t of cases())q+=t.valid?`select ${schema}.guru_validate('document',${json(t.p)});`+a('true'):deny(`perform ${schema}.guru_validate('document',${json(t.p)})`);
 const full=Object.fromEntries(profileFields.map(f=>[f.key,'Synthetic']));
 q+=`select ${schema}.guru_validate('profile',${json(full)});`+a('true');
 q+=deny(`perform ${schema}.guru_validate('profile',${json({...full,unknown:''})})`);
 q+=`insert into auth.users(id,email,email_confirmed_at) values ${ids.map(id=>`(${quote(id)},${quote('catalog-'+id+'@example.invalid')},now())`).join(',')};insert into ${schema}.guru_members(user_id,active) values ${ids.map(id=>`(${quote(id)},true)`).join(',')};set local role authenticated;select set_config('request.jwt.claim.sub',${quote(ids[0])},true);
 select set_config('guru.cat_p',${schema}.guru_save_profile(null,0,${json(full)})::text,true);
 select set_config('guru.cat_a',${schema}.guru_save_assignment(null,0,jsonb_build_object('profile_id',current_setting('guru.cat_p'),'year','','semester','','grade','1','subject','','group','','label',''))::text,true);
 select set_config('guru.cat_d',${schema}.guru_save_document(null,0,current_setting('guru.cat_a')::uuid,${json(createTemplate('prota'))})::text,true);`;
 q+=a(`(select snapshot->'template'=${json({...catalogue.find(d=>d.id==='prota'),status:'draft',format:'guru-catalog-v1'})} from ${schema}.guru_documents)`);
 q+=deny(`perform ${schema}.guru_save_document(current_setting('guru.cat_d')::uuid,0,current_setting('guru.cat_a')::uuid,${json(createTemplate('prota'))})`,'PT409');
 q+=deny(`perform ${schema}.guru_catalog_contract()`,'42501');
 q+=`select set_config('request.jwt.claim.sub',${quote(ids[1])},true);`+a(`(select count(*)=0 from ${schema}.guru_documents)`)+deny(`perform ${schema}.guru_history(current_setting('guru.cat_d')::uuid)`,'42501');
 q+=`reset role;rollback;`;await sql(q);
 const left=await readonlyQuery(`select exists(select 1 from pg_namespace where nspname=${quote(schema)}) or exists(select 1 from auth.users where id in (${ids.map(quote).join(',')})) leftover`);if(left[0].leftover||!isDeepStrictEqual(before,await membership()))throw Error('Cleanup or membership drift');
 const result={assertions:n,hash:digest(s),templates:catalogue.length,grades:6,rollback:true,membershipUnchanged:true};console.log('PASS CATALOG SQL',JSON.stringify(result));return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)runTest().catch(e=>{console.error('CATALOG_SQL_FAILED',e.message);process.exitCode=1;});
