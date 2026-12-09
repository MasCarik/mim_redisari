import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,validate} from '../portal/guru/model.js';
import {createTemplate,validateTemplate} from '../portal/guru/catalog.js';
import {documentPayloadSupported,recoverPayload,recoveryLeaves} from '../portal/guru/recovery.js';

test('routing malformed catalogue never falls through to legacy; source immutable',()=>{
 for(const p of [null,[],{...blank('jurnal'),objectives:[]},{...blank('jurnal'),template_id:''},{...blank('jurnal'),extra:'unmapped'}])assert.equal(documentPayloadSupported(p),false);
 assert.equal(documentPayloadSupported({...blank('jurnal'),objectives:null}),true);
 assert.equal(documentPayloadSupported(createTemplate('prota')),true);
 const source={...blank('jurnal'),title:'<img src=x onerror=alert(1)>',objectives:['not coerced'],steps:'x'.repeat(8001),extra:{note:'keep me'}};
 const before=structuredClone(source),result=recoverPayload(source,blank('jurnal'));
 assert.deepEqual(source,before);assert.equal(result.payload.title,source.title);assert.equal(result.payload.steps,source.steps);
 assert.equal(result.payload.objectives,'');assert.ok(result.unmapped.some(x=>x.path==='payload.objectives.0'));
 assert.ok(result.unmapped.some(x=>x.value==='keep me'));assert.throws(()=>validate('document',result.payload));
});
test('null and empty array offer genuinely blank draft without recovered content',()=>{
 for(const source of [null,[]]){const result=recoverPayload(source,blank('jurnal'));assert.deepEqual(result.payload,blank('jurnal'));assert.deepEqual(result.mapped,[]);assert.equal(recoveryLeaves(source).length,1);}
});
test('catalogue recovery preserves matching strings/cells; rejects non-strings, unknown fields and invalid values explicitly',()=>{
 const target=createTemplate('prota',{grade:'3'}),source={...structuredClone(target),identity:{grade:'6'},values:{basis:'Teks asli',adjustment:42,extra:'Tetap di sumber'},tables:{units:[{unit:'Unit',objective:'Tujuan',semester1:'2',semester2:'3',total:'999'},{unit:['no'],objective:'Teks kedua',semester1:2,semester2:'NaN',total:0}]}};
 const before=structuredClone(source),r=recoverPayload(source,target);validateTemplate(r.payload);
 assert.deepEqual(source,before);assert.equal(r.payload.identity.grade,'3');assert.equal(r.payload.values.basis,'Teks asli');assert.equal(r.payload.values.adjustment,'');
 assert.equal(r.payload.tables.units[0].total,'5');assert.equal(r.payload.tables.units[1].objective,'Teks kedua');assert.equal(r.payload.tables.units[1].semester1,'');
 assert.ok(r.unmapped.some(x=>x.path==='payload.tables.units.0.total'));assert.ok(r.unmapped.some(x=>x.path==='payload.values.extra'));
 const long={...target,title:'x'.repeat(201)};const rejected=recoverPayload(long,target);assert.equal(rejected.payload.title,target.title);assert.ok(rejected.unmapped.some(x=>x.path==='payload.title'));
});
