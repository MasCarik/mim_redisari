import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultCurriculum,validateCurriculum,readiness} from '../edu/curriculum.js';
import {references,limitations} from '../edu/references.js';
import {filterItems} from '../edu/core.js';
test('legacy metadata stays unverified; phase and grade compatible',()=>{
 assert.equal(validateCurriculum(undefined,'1').valid,true);
 assert.equal(validateCurriculum(undefined,'1',true).valid,false);
 for(const [grade,phase] of [['1','A'],['2','A'],['3','B'],['4','B'],['5','C'],['6','C']]) assert.equal(validateCurriculum({...defaultCurriculum(),phase},grade).valid,true);
 assert.equal(validateCurriculum({...defaultCurriculum(),phase:'C'},'1').valid,false);
});
test('editorial readiness requires evidence or explicit nonmapping; no mandatory panca',()=>{
 const c={...defaultCurriculum(),phase:'A',subject:'Literasi',context:'intrakurikuler',cp_status:'not-mapped',cp_reason:'Praktik umum, bukan pemetaan normatif',rights_status:'verified',source_status:'verified'};
 assert.equal(validateCurriculum(c,'1',true).valid,true);
 assert.equal(readiness({curriculum:c}).every(([,v])=>v),true);
 for(const key of ['rights_status','source_status']) assert.equal(validateCurriculum({...c,[key]:'unverified'},'1',true).valid,false);
 assert.equal(validateCurriculum({...c,cp_reason:''},'1').valid,false);
 assert.equal(validateCurriculum({...c,cp_status:'verified'},'1').valid,false);
 assert.equal(validateCurriculum({...c,cp_status:'verified',cp_reference:'Dokumen',cp_version:'2025',cp_element:'Elemen',cp_citation:'Halaman 2'},'1',true).valid,true);
});
test('metadata strict shape types and choices',()=>{
 const c=defaultCurriculum();
 for(const invalid of [[],{}, {...c,extra:true},{...c,schema_version:2},{...c,subject:'x'.repeat(121)},{...c,cp_citation:[]},{...c,panca_cinta:['ilmu','ilmu']},{...c,dimensions:['invalid']},{...c,context:'mata-pelajaran-kbc'}]) assert.equal(validateCurriculum(invalid,'1').valid,false);
});
test('curriculum filters and source registry honest boundaries',()=>{
 const rows=[{payload:{grade:'1'},curriculum:{phase:'A',subject:'Literasi'}}];
 assert.equal(filterItems(rows,{phase:'A',subject:'Literasi'}).length,1); assert.equal(filterItems(rows,{phase:'B'}).length,0);
 assert.equal(references.length,13); assert.ok(references.every(r=>r.checked==='2026-12-06'&&r.evidence&&r.scope&&new URL(r.url).protocol==='https:'));
 assert.match(limitations,/belum dibaca lengkap/);
});
