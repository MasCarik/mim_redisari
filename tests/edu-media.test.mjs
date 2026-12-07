import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateMedia,visuals,illustration,renderMedia,renderStudentSheet,optionResult,renderPositionMap} from '../edu/media.js';
const fixture=()=>({schema_version:1,guide:'PRIVATE GUIDE SENTINEL',cards:['a','b','c'].map((id,i)=>({id,label:'Card '+id,text:'<img src=x onerror=alert(1)>',visual:'seed',x:i*50,y:100-i*50,value:i})),activities:['match','count','choice','deliberate'].map((kind,i)=>({id:'activity-'+i,kind,prompt:'Observe '+kind,card_ids:['a','b'],options:[{label:'Option A',feedback:'ANSWER SENTINEL',correct:true},{label:'Option B',feedback:'RETRY SENTINEL',correct:kind==='deliberate'}],target:2})),worksheet:['Describe','Draw','Explain']});
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.style={};this.dataset={};this._text='';}
  set textContent(v){this._text=String(v);this.children=[];}
  get textContent(){return this._text+this.children.map(n=>n.textContent).join(' ');}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this._text='';this.children=nodes;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  focus(){this.focused=true;}
}
const doc={createElement:t=>new Element(t),createElementNS:(ns,t)=>{assert.equal(ns,'http://www.w3.org/2000/svg');return new Element(t);}};
const all=n=>[n,...n.children.flatMap(all)];
const click=(root,label)=>{const b=all(root).find(n=>n.tag==='button'&&n.textContent===label);assert.ok(b,label);b.onclick();};
test('strict migration contract: keys, bounds, references, enums and primitive types',()=>{
  assert.equal(validateMedia(fixture()).valid,true);
  for(const value of [null,undefined])assert.equal(validateMedia(value).missing,true);
  const mutations=[m=>m.extra=true,m=>m.schema_version=2,m=>m.guide='x'.repeat(6001),m=>m.cards.pop(),m=>m.cards[0].id='Bad ID',m=>m.cards[1].id='a',m=>m.cards[0].visual='script',m=>m.cards[0].x=NaN,m=>m.cards[0].y=101,m=>m.cards[0].value='2',m=>m.activities[0].card_ids=['missing'],m=>m.activities[0].card_ids=['a','a'],m=>m.activities[0].target=-1,m=>m.activities[0].options[0].correct='true',m=>m.activities[0].options[0].extra='x',m=>m.activities[1].id=m.activities[0].id,m=>m.worksheet[0]={},m=>m.guide='bad\u0001'];
  for(const mutate of mutations){const m=fixture();mutate(m);assert.equal(validateMedia(m).valid,false);assert.throws(()=>renderMedia(doc,m));}
  const m=fixture();m.guide='😀'.repeat(6000);assert.equal(validateMedia(m).valid,true);
});
test('all ten original SVGs contain only authored safe geometric tags and attributes',()=>{
  for(const type of visuals){const svg=illustration(doc,type);assert.ok(svg.children.length>0);for(const n of all(svg)){assert.ok(['svg','line','circle','rect','polygon','path','ellipse'].includes(n.tag));assert.ok(Object.keys(n.attrs).every(k=>!/^on|href|src/.test(k)));}}
});
test('student sheet contains prompts, spaces, literal text and all cards but no guide/answers/target',()=>{
  const m=fixture();for(const mode of ['media','worksheet']){const sheet=renderStudentSheet(doc,m,mode);assert.doesNotMatch(sheet.textContent,/SENTINEL|Target hitungan/);assert.match(sheet.textContent,/<img src=x/);assert.equal(all(sheet).filter(n=>n.className==='media-card').length,3);assert.equal(all(sheet).filter(n=>n.tag==='img').length,0);assert.equal(all(sheet).filter(n=>n.className==='answer-space').length,7);}
});
test('choices reveal only selected feedback; deliberate has no moral grading',()=>{
  const m=fixture(),root=renderMedia(doc,m);assert.doesNotMatch(root.textContent,/SENTINEL/);
  click(root,'Option B');assert.match(root.textContent,/Belum sesuai.*RETRY SENTINEL/);assert.doesNotMatch(root.textContent,/ANSWER SENTINEL/);
  click(root,'Option A');assert.match(root.textContent,/Sesuai.*ANSWER SENTINEL/);
  assert.match(optionResult(m.activities[3],1),/bukan nilai moral/);assert.doesNotMatch(optionResult(m.activities[3],1),/Belum sesuai/);
  click(root,'Berikutnya');assert.doesNotMatch(root.textContent,/SENTINEL/);
  assert.ok(all(root).some(n=>n.tag==='h2'&&n.attrs.tabindex==='-1'&&n.focused));
  click(root,'Tambah satu');click(root,'Periksa hitungan');assert.match(root.textContent,/Belum sesuai/);
  click(root,'Tambah satu');click(root,'Periksa hitungan');assert.match(root.textContent,/Hitungan sesuai/);
  assert.equal(all(root).filter(n=>n.tag==='output')[0].textContent,'2');
  click(root,'Lihat petunjuk / pembahasan');assert.match(root.textContent,/Target hitungan: 2/);
  click(root,'Reset aktivitas');assert.match(root.textContent,/0 sudah dijelajahi/);assert.doesNotMatch(root.textContent,/SENTINEL/);
  click(root,'Kartu berikutnya');assert.ok(root.textContent.includes('Card b'));
});
test('position map uses schema coordinates with accessible numbered fallback',()=>{
  const map=renderPositionMap(doc,fixture().cards),marks=all(map).filter(n=>n.className==='map-marker');assert.equal(marks[0].style.left,'0%');assert.equal(marks[0].style.top,'0%');assert.equal(marks[2].style.top,'100%');assert.match(map.textContent,/X 100, Y 0/);
});
test('integration preserves identity lifecycle and independent print modes with fallback',async()=>{
  const source=await readFile('portal/edu/workspace.js','utf8'),css=await readFile('edu/media.css','utf8'),html=await readFile('portal/edu/index.html','utf8'),renderer=await readFile('edu/media.js','utf8');
  assert.match(html,/href="\/edu\/media.css"/);assert.match(source,/validateMedia\(row.media\)/);assert.match(source,/Panduan asli tetap tersedia/);
  assert.match(source,/printMode.onchange=.*preview.dataset.printMode/);assert.match(source,/beforeprint/);assert.match(source,/restorePrintDetails/);assert.match(source,/closePreview\(\)/);assert.match(source,/pagehide/);
  assert.match(css,/@page\{size:A4/);assert.match(css,/data-print-mode=teacher/);assert.match(css,/data-print-mode=media/);assert.match(css,/data-print-mode=worksheet/);assert.match(css,/break-inside:avoid!important/);
  assert.doesNotMatch(renderer,/innerHTML|fetch\(|localStorage|sessionStorage|console\./);
});
