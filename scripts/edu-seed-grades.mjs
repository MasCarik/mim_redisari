// Trusted seed: content only from ignored local JSON. Never changes roles or publication gates.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {checkProject,readonlyQuery,querySQL} from './edu-db.mjs';
import {validatePayload} from '../edu/core.js';
import {defaultCurriculum,validateCurriculum} from '../edu/curriculum.js';
export function preparePackages(packages) {
  assert.deepEqual(packages.map(p=>p.payload.grade).sort(),['1','4','6']);
  return packages.map(({payload,phase,subject,panca_cinta})=>{
    assert.ok(validatePayload(payload).valid);assert.equal(payload.license,'');
    for(const k of ['objectives','tools','steps','assessment','adaptation','sources']) assert.ok(payload[k].length>=250,'Incomplete '+k);
    assert.match(payload.sources,/ORIGINAL/);assert.match(payload.sources,/AI/);
    const curriculum={...defaultCurriculum(),phase,subject,panca_cinta,context:'intrakurikuler',cp_status:'not-mapped',cp_reason:'Rancangan original untuk telaah; CP/KOM/ISMUBA belum diverifikasi. Bukan klaim pemenuhan CP atau perangkat semua mapel/semester.'};
    assert.ok(validateCurriculum(curriculum,payload.grade).valid);
    return {payload,curriculum,notes:'Draft original berbantuan AI; belum ditelaah/belum diuji lapangan. Penyusun manusia, lisensi, hak dan sumber paket perlu pemeriksaan. Reviewer independen belum disetujui. Tidak boleh diterbitkan sebelum telaah dan persetujuan pengguna.'};
  });
}
const q=s=>"'"+s.replaceAll("'","''")+"'";
const j=o=>q(JSON.stringify(o))+'::jsonb';
async function main(){
  await checkProject();
  const owner='3add700a-cd52-462c-a257-90d5c8b5d863';
  const packages=preparePackages(JSON.parse(await readFile('.vercel/private/edu-additional.json','utf8')));
  const before=await readonlyQuery("select count(*) as n from public.edu_items");
  assert.ok([3,6].includes(Number(before[0].n)));
  const statements=packages.map(({payload,curriculum,notes})=>`do $seed$ declare r public.edu_items%rowtype; n integer; begin
    select count(*) into n from public.edu_items where payload->>'grade'=${q(payload.grade)};
    if n>1 then raise exception 'EDU_SEED_DUPLICATE'; end if;
    select * into r from public.edu_items where payload->>'grade'=${q(payload.grade)};
    if found then
      if r.author_id<>'${owner}'::uuid or r.state<>'draft' or r.payload<>${j(payload)} or r.curriculum<>${j(curriculum)} or r.editorial_notes<>${q(notes)} or r.reviewer_id is not null then raise exception 'EDU_SEED_CONFLICT'; end if;
    else perform public.edu_save_curriculum(null,0,${j(payload)},${j(curriculum)},${q(notes)}); end if;
  end $seed$;`).join('\n');
  if(process.argv.includes('--apply')) await querySQL(`begin;select pg_advisory_xact_lock(202612060005);set local role authenticated;select set_config('request.jwt.claim.sub','${owner}',true);${statements}commit;`);
  const result=await readonlyQuery("select payload->>'grade' as grade,state,version,reviewer_id is null and reviewed_version is null as no_review,(select count(*) from public.edu_versions v where v.item_id=i.id) as snapshots,(select count(*) from public.edu_audit a where a.item_id=i.id and action='save') as save_audits from public.edu_items i order by payload->>'grade'");
  if(process.argv.includes('--apply')){
    assert.deepEqual(result.map(r=>r.grade),['1','2','3','4','5','6']);
    assert.ok(result.every(r=>r.state==='draft'&&r.no_review&&Number(r.snapshots)===r.version&&Number(r.save_audits)===r.version));
  }
  console.log('GRADE_STATUS_NON_CONTENT',JSON.stringify(result));
  console.log('SAFETY',JSON.stringify(await querySQL("select (select count(*) from public.edu_catalog()) as published,(select count(*) from public.edu_role_audit) as role_audits,(select registration_enabled from public.admission_service_settings limit 1) as registration_enabled")));
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('/edu-seed-grades.mjs')) await main();
