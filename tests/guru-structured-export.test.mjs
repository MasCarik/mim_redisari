import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogue,createTemplate,computeTotals} from '../portal/guru/catalog.js';
import {exportBlocks,structuredDocx,xlsx} from '../portal/guru/structured-export.js';
import {blank,kinds} from '../portal/guru/model.js';
import {clean} from '../portal/guru/exporter.js';
import {unzip} from './guru-export.test.mjs';
const row=(d,grade='1')=>({version:3,payload:createTemplate(d.id,{grade},{name:'Identitas arsip'}),snapshot:{template:{...structuredClone(d),format:'guru-catalog-v1'},profile:{payload:{name:'PROFIL BARU DILARANG'}},references:{version:7,payload:{limits:['Batas arsip'],sources:[{title:'Sumber arsip',url:'https://example.invalid',verificationlevel:'partial'}]}}}});
test('credential-shaped text is redacted in all export projections',()=>{for(const value of ['gsk_mockSecret','sk-proj-mockSecret','api_key=mockSecret','token=mockSecret','secret=mockSecret','password=mockSecret','Authorization: Bearer mockSecret','https://example.invalid/?signature=mockSecret'])assert.ok(!clean(value).includes('mockSecret'));});
test('archive descriptor and references are selected without live replacement; input immutable',()=>{const r=row(catalogue[0]);r.snapshot.template.fields[0].label='Label arsip';r.snapshot.template.help='Panduan arsip';const before=JSON.stringify(r),b=exportBlocks(r,{history:true});assert.ok(b.some(b=>b.text==='Label arsip'));assert.ok(b.some(b=>b.text==='Panduan arsip'));structuredDocx(r);xlsx(r);assert.equal(JSON.stringify(r),before);});
for(const d of catalogue)for(const grade of ['1','2','3','4','5','6'])test('OOXML '+d.id+' kelas '+grade,()=>{
 const r=row(d,grade),before=JSON.stringify(r);
 for(const t of d.tables)if(!t.printOnly)r.payload.tables[t.key]=[Object.fromEntries(t.columns.map(c=>[c.key,c.type==='number'?'2':'Isi < & >']))];
 r.payload=computeTotals(r.payload);const selected=JSON.stringify(r),blocks=exportBlocks(r,{history:true});
 const word=unzip(structuredDocx(r,{history:true}))['word/document.xml'],excel=unzip(xlsx(r,{history:true}))['xl/worksheets/sheet1.xml'];
 assert.equal(JSON.stringify(r),selected);assert.ok(before);assert.match(word,/Identitas arsip/);assert.doesNotMatch(word,/PROFIL BARU/);assert.match(word,/ARSIP IMMUTABLE versi 3/);assert.match(excel,/Batas arsip/);assert.match(excel,/Sumber arsip/);assert.doesNotMatch(excel,/<f[ >]/);
 assert.equal((word.match(/<w:tbl>/g)||[]).length,d.tables.length);
 assert.equal((excel.match(/<c /g)||[]).length,(excel.match(/t="inlineStr"/g)||[]).length);
 for(const [i,t]of d.tables.entries()){const b=blocks.filter(b=>b.headers)[i];assert.equal(b.rows.length,t.printOnly?t.blankRows:1);if(t.printOnly)assert.ok(b.rows.every(r=>r.every(c=>c==='')));}
 assert.doesNotMatch(word,/<tag>|< &/);
});
test('literal formulas, escaping, redaction, source parity and unsaved',()=>{
 const r=row(catalogue[0]);r.payload.values.basis='=HYPERLINK("bad")\n+1\n-1\n@SUM(A1) <tag> & 11111111-1111-4111-8111-111111111111 access_token=hidden';
 const b=exportBlocks(r,{unsaved:true}),w=unzip(structuredDocx(r,{unsaved:true}))['word/document.xml'],x=unzip(xlsx(r,{unsaved:true}))['xl/worksheets/sheet1.xml'];
 for(const text of ['BELUM DISIMPAN','=HYPERLINK','@SUM(A1)','[identitas internal dihapus]','[token dihapus]']){assert.ok(w.includes(text));assert.ok(x.includes(text));}
 assert.ok(x.includes(String.fromCharCode(38)+'lt;tag'+String.fromCharCode(38)+'gt;'));assert.doesNotMatch(x,/<f[ >]|access_token=hidden|11111111-1111/);assert.ok(b.some(b=>b.text?.includes('BELUM DISIMPAN')));
});
test('unsupported archive, malformed totals and overbound rows fail closed',()=>{
 const r=row(catalogue[0]);delete r.snapshot.template;assert.throws(()=>structuredDocx(r));assert.doesNotThrow(()=>structuredDocx(r,{unsaved:true}));r.snapshot.template={...catalogue[1],format:'guru-catalog-v1'};assert.throws(()=>xlsx(r));
 const valid=row(catalogue[0]),t=catalogue[0].tables[0];valid.payload.tables.units=Array.from({length:t.maxRows+1},()=>Object.fromEntries(t.columns.map(c=>[c.key,''])));assert.throws(()=>xlsx(valid));
 valid.payload.tables.units=[{unit:'',objective:'',semester1:'1',semester2:'2',total:'999'}];assert.throws(()=>structuredDocx(valid));
});
test('legacy Excel uses same allowlisted snapshot lines without changing legacy API',()=>{for(const k of Object.keys(kinds)){const r={version:1,payload:{...blank(k),title:'Legacy',objectives:'=1+1'},snapshot:{profile:{payload:{name:'Lama'}}}};const x=unzip(xlsx(r))['xl/worksheets/sheet1.xml'];assert.match(x,/Lama/);assert.match(x,/=1\+1/);assert.doesNotMatch(x,/<f[ >]/);}});
