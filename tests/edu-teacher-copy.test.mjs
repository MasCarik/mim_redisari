import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {grades,phaseFor,groupByGrade,emptyIdentity,validateIdentity,identityLines,renderIdentity} from '../edu/teacher-copy.js';
import {preparePackages} from '../scripts/edu-seed-grades.mjs';
test('six classes use metadata, never title guesses; phases remain separate',()=>{
 const rows=grades.map(grade=>({payload:{grade,title:'Judul kelas 99'}}));
 const groups=groupByGrade(rows);
 assert.deepEqual(Object.keys(groups),grades);
 for(const grade of grades)assert.equal(groups[grade][0].payload.grade,grade);
 assert.deepEqual(grades.map(phaseFor),['A','A','B','B','C','C']);
 assert.equal(groupByGrade([])['6'].length,0);
});
test('identity is replaceable, optional, bounded, resettable and literal',()=>{
 const initial=emptyIdentity();assert.match(identityLines(initial,'1')[0][1],/belum diisi/);
 assert.equal(identityLines(initial,'1').length,3);
 const first={...initial,teacher:'Guru pertama'};const second={...first,teacher:'<img src=x onerror=alert(1)>'};
 assert.equal(validateIdentity(second).valid,true);
 assert.equal(first.teacher,'Guru pertama');assert.equal(emptyIdentity().teacher,'');
 assert.equal(validateIdentity({...initial,teacher:'x'.repeat(101)}).valid,false);
 assert.equal(validateIdentity({...initial,number:'x\n'}).valid,false);
 const doc={createElement:()=>({children:[],append(n){this.children.push(n);}})};
 const rendered=renderIdentity(doc,second,'6');
 assert.ok(rendered.children[0].textContent.includes(second.teacher));
 assert.match(rendered.children[2].textContent,/6 \/ C/);
});
test('identity never serialized or transported; full editorial status and attribution retained',async()=>{
 const module=await readFile('edu/teacher-copy.js','utf8'),workspace=await readFile('portal/edu/workspace.js','utf8');
 assert.doesNotMatch(module,/localStorage|sessionStorage|fetch\(|innerHTML|console\./);
 assert.doesNotMatch(workspace,/localStorage|sessionStorage|innerHTML/);
 assert.match(workspace,/renderPayload\(document,row.payload\)/);
 assert.match(workspace,/renderCurriculum\(document,row.curriculum\)/);
 assert.match(workspace,/PRIVAT.*row.state.*row.version/);
 assert.match(workspace,/belum diverifikasi/);
 assert.match(workspace,/classNav.replaceChildren\(\)/);
 assert.match(workspace,/pagehide/);
});
test('private seed rejects missing classes or placeholder content before DB access',()=>{
 assert.throws(()=>preparePackages([]));
 const rows=['1','4','6'].map(grade=>({payload:{grade,title:'Not ready'}}));
 assert.throws(()=>preparePackages(rows));
});
