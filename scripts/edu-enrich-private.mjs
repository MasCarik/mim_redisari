// Trusted one-time enrichment. Private content is read only from ignored local storage.
// No publication, role grants, Auth changes, direct item updates or gate overrides.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {checkProject,readonlyQuery,querySQL} from './edu-db.mjs';
import {validatePayload} from '../edu/core.js';
import {defaultCurriculum,validateCurriculum} from '../edu/curriculum.js';
const owner='3add700a-cd52-462c-a257-90d5c8b5d863';
const q=s=>"'"+s.replaceAll("'","''")+"'";
const j=o=>q(JSON.stringify(o))+'::jsonb';
await checkProject();
const packages=JSON.parse(await readFile('.vercel/private/edu-packages.json','utf8'));
assert.equal(packages.length,3);
const rows=await readonlyQuery(`select id,author_id,state,version,payload,curriculum,editorial_notes,reviewer_id,reviewed_version from public.edu_items order by id`);
const identities=await readonlyQuery(`select count(*) as confirmed from auth.users where id='${owner}' and email='jrjoehero@gmail.com' and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<now())`);
assert.equal(Number(identities[0].confirmed),1);
assert.equal(rows.length,3);
const operations=packages.map(({payload,phase,subject})=>{
 assert.ok(validatePayload(payload).valid); assert.equal(payload.license,'');
 const row=rows.find(r=>r.payload.theme===payload.theme);
 assert.ok(row); assert.equal(row.author_id,owner); assert.equal(row.state,'draft'); assert.equal(row.version,1);
 assert.equal(row.reviewer_id,null); assert.equal(row.reviewed_version,null);
 assert.equal(row.payload.author,''); assert.equal(row.payload.license,'');
 const curriculum={...defaultCurriculum(),phase,subject,context:payload.theme==='akhlak'?'budaya-madrasah':'intrakurikuler',cp_status:'not-mapped',cp_reason:'Rancangan kegiatan original; tidak dipetakan ke CP. Dokumen CP dan KOM sekolah yang relevan belum ditelaah. Bukan klaim pemenuhan CP.'};
 assert.ok(validateCurriculum(curriculum,payload.grade).valid);
 return {row,payload,curriculum};
});
console.log('PREFLIGHT: 3 exact private v1 drafts; confirmed existing author; rights/source unverified; license unset.');
if(process.argv[2]==='--apply'){
 await mkdir('.vercel/private',{recursive:true});
 await writeFile('.vercel/private/edu-before-enrichment.json',JSON.stringify(rows,null,2),{flag:'wx'});
 const statements=operations.map(({row,payload,curriculum})=>`select public.edu_save_curriculum('${row.id}',${row.version},${j(payload)},${j(curriculum)},${q('Draf original berbantuan AI 2026-12-06; belum diuji lapangan/belum ditelaah. Konfirmasi penulis manusia, periksa sumber dan hak, tentukan lisensi sah, telaah pedagogis. Jangan menandai verified sebelum pemeriksaan. Reviewer independen confirmed dengan persetujuan pengelola masih diperlukan; author tidak boleh menyetujui sendiri.')});`).join('\n');
 await querySQL(`begin;select pg_advisory_xact_lock(202612060004);set local role authenticated;select set_config('request.jwt.claim.sub','${owner}',true);${statements}commit;`);
 const result=await readonlyQuery("select payload->>'title' as title,payload->>'theme' as theme,state,version,reviewer_id is null as no_review,(select count(*) from public.edu_versions v where v.item_id=i.id) as snapshots,(select count(*) from public.edu_audit a where a.item_id=i.id and a.action='save') as save_audits from public.edu_items i order by payload->>'theme'");
 assert.ok(result.every(r=>r.state==='draft'&&r.version===2&&r.no_review&&Number(r.snapshots)===2&&Number(r.save_audits)===2));
 console.log('ENRICHED_PRIVATE',JSON.stringify(result));
 console.log('SAFETY',JSON.stringify(await querySQL("select (select count(*) from public.edu_catalog()) as published,(select count(*) from public.edu_role_audit) as role_audits,(select registration_enabled from public.admission_service_settings limit 1) as registration_enabled")));
}else console.log('Dry run only. Use --apply after review; version conflicts abort the entire transaction.');
