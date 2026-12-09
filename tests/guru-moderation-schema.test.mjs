import test from 'node:test';
import assert from 'node:assert/strict';
import registry from '../supabase/guru-references.json' with {type:'json'};
import {catalogue} from '../portal/guru/catalog.js';
import {providerFormat, decodeProviderOutput, validateOutput, referencesFor, buildMessages} from '../supabase/functions/guru-moderation/validation.js';
const refs = referencesFor(registry), d = catalogue.find(x => x.id === 'modul-ajar');
const fixture = () => ({fieldSuggestions:{objectives:'Mengenali pola bilangan',cp:null},tableSuggestions:{activities:[{stage:'Inti',teacher:'Tunjukkan pola',learner:'Jelaskan pola',minutes:'20'}]},rationale:'Latihan bertahap.',questions:[],verification:{requiresTeacherReview:true,sourcesNeedVerification:true,legalComplianceAssessed:false,autoApproved:false},references:[]});
test('regresi sintetis live: JSON number minutes gagal pada path tepat, string sah',()=>{
 const x=fixture();delete x.fieldSuggestions.cp;x.tableSuggestions.activities[0].minutes=20;
 assert.throws(()=>validateOutput(x,d,refs),e=>e.validation.path==='$.tableSuggestions.activities[0].minutes'&&e.validation.code==='text_type');
 x.tableSuggestions.activities[0].minutes='20';assert.equal(validateOutput(x,d,refs),x);
});
test('schema semua template strict, sel numerik tetap string dan slot opsional null',()=>{
 for(const descriptor of catalogue){const f=providerFormat(descriptor,refs);assert.equal(f.type,'json_schema');assert.equal(f.json_schema.strict,true);
 const visit=s=>{if(s.type==='object'){assert.equal(s.additionalProperties,false);assert.deepEqual(s.required,Object.keys(s.properties));Object.values(s.properties).forEach(visit);}if(s.items)visit(s.items);if(s.anyOf)s.anyOf.forEach(visit);};visit(f.json_schema.schema);
 for(const field of descriptor.fields.filter(f=>!f.computed&&!f.readOnly))assert.equal(f.json_schema.schema.properties.fieldSuggestions.properties[field.key].anyOf[0].type,'string');
 for(const t of descriptor.tables.filter(t=>!t.printOnly))for(const c of t.columns.filter(c=>!c.computed&&!c.readOnly))assert.equal(f.json_schema.schema.properties.tableSuggestions.properties[t.key].anyOf[0].items.properties[c.key].anyOf[0].type,'string');
 for(const t of descriptor.tables.filter(t=>t.printOnly))assert.equal(Object.hasOwn(f.json_schema.schema.properties.tableSuggestions.properties||{},t.key),false);
 }
});
test('adaptasi hanya null pada slot dikenal; final shape tetap subset string',()=>{
 const out=decodeProviderOutput(fixture(),d,refs);assert.equal(Object.hasOwn(out.fieldSuggestions,'cp'),false);assert.equal(out.tableSuggestions.activities[0].minutes,'20');validateOutput(out,d,refs);
 const messages=buildMessages({},d,refs);assert.match(messages[0].content,/bukan JSON number/);assert.match(messages[0].content,/CP manual/);
});
test('negatif: tidak coercion, allowlist/PII/range/flags/unknown/empty-row tetap fail closed',()=>{
 for(const mutate of [x=>x.tableSuggestions.activities[0].minutes=20,x=>x.tableSuggestions.activities[0].minutes='-1',x=>x.tableSuggestions.activities[0].minutes='100001',x=>x.fieldSuggestions.objectives='Nama siswa: Budi',x=>x.fieldSuggestions.unknown=null,x=>x.tableSuggestions.unknown=null,x=>x.tableSuggestions.activities=[{minutes:null}],x=>x.references=[{id:refs[0].id,locator:'palsu'}],x=>x.verification.autoApproved=true,x=>x.extra=null]){const x=fixture();mutate(x);assert.throws(()=>decodeProviderOutput(x,d,refs));}
});

test('token referensi exact memetakan pasangan registry; token palsu/duplikat ditolak',()=>{const x=fixture();x.references=[JSON.stringify([refs[0].id,refs[0].locator])];assert.deepEqual(decodeProviderOutput(x,d,refs).references,[{id:refs[0].id,locator:refs[0].locator}]);x.references.push(x.references[0]);assert.throws(()=>decodeProviderOutput(x,d,refs));x.references=[JSON.stringify([refs[0].id,'palsu'])];assert.throws(()=>decodeProviderOutput(x,d,refs));});

test('tanpa tabel memakai null transport saja, final tetap objek kosong',()=>{const r=catalogue.find(x=>x.id==='rpp-ringkas');const x=fixture();x.fieldSuggestions={objectives:'Mengenali pola'};x.tableSuggestions=null;assert.equal(providerFormat(r,refs).json_schema.schema.properties.tableSuggestions.type,'null');assert.deepEqual(decodeProviderOutput(x,r,refs).tableSuggestions,{});assert.throws(()=>decodeProviderOutput(x,d,refs));});
