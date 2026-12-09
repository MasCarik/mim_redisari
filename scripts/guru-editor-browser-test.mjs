// Local Chromium + mock Auth/RPC/provider only. No database or live AI.
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {catalogue} from '../portal/guru/catalog.js';
import {crc32} from '../portal/guru/exporter.js';
const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');let modulePath;
for(const dir of await readdir(cache)){const root=path.join(cache,dir,'node_modules','playwright');try{if(JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version==='1.57.0')modulePath=path.join(root,'index.mjs');}catch{}}
if(!modulePath)throw Error('Playwright 1.57.0 diperlukan');
const {chromium}=await import(pathToFileURL(modulePath).href),browser=await chromium.launch({headless:true,channel:'chrome'});
try{for(const width of [320,390,1440]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:width===1440?'no-preference':'reduce'}),page=await context.newPage(),errors=[];
 const backend='https://abcdefghijklmnopqrst.supabase.co',profile={id:'p',payload:{name:'Guru privat',school:'Madrasah privat',number:''}},assignment={id:'a',payload:{profile_id:'p',year:'2026',semester:'1',grade:'3',subject:'Matematika',group:'Privat',label:'Kelas 3'}};
 let saves=0,moderations=0,delay=0,rejectSave=false,badSnapshot=false;const versions=[],backendRequests=[];
 const ws={member:true,profiles:[profile],assignments:[assignment],documents:[],references:{payload:{sources:[]}}};
 const response={fieldSuggestions:{objectives:'Tujuan usulan'},tableSuggestions:{},rationale:'Selaraskan dengan asesmen',questions:['Apakah sumber CP sudah diperiksa?'],references:[],verification:{requiresTeacherReview:true,sourcesNeedVerification:true,legalComplianceAssessed:false,autoApproved:false}};
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('http://localhost:8787/**',async r=>{const url=new URL(r.request().url());if(url.pathname==='/portal/config.js')return r.fulfill({contentType:'application/javascript',body:'window.MIM_PORTAL_CONFIG='+JSON.stringify({supabaseUrl:backend,publishableKey:'sb_publishable_mock'})});const file=url.pathname==='/'?'portal/guru/index.html':url.pathname.slice(1);try{return r.fulfill({contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'application/octet-stream',body:await readFile(file)});}catch{return r.fulfill({status:404,body:''});}});
 await context.route(backend+'/**',async r=>{const name=new URL(r.request().url()).pathname.split('/').pop(),body=r.request().postDataJSON();const json=(data,status=200)=>r.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
 if(name==='token')return json({access_token:'mock',refresh_token:'mock-refresh',expires_in:3600});if(name==='logout')return json({});if(name==='guru_workspace')return json(ws);if(name==='guru_history')return json(versions);
 if(name==='guru-moderation'){moderations++;assert.equal(r.request().headers().authorization,'Bearer mock');assert.doesNotMatch(JSON.stringify(body),/Guru privat|Madrasah privat|Privat|profile_id/);if(delay)await new Promise(resolve=>setTimeout(resolve,delay));try{return await json(response);}catch{return;}}
 if(name==='guru_save_document'){saves++;if(rejectSave)return json({code:'22023'},400);assert.equal(body.p_version,ws.documents[0]?.version||0);const d=catalogue.find(d=>d.id===body.p_payload.template_id);const row={id:'saved',version:body.p_version+1,assignment_id:body.p_assignment,payload:body.p_payload,snapshot:{profile,assignment,references:ws.references,template:badSnapshot?{version:1}:{...d,format:'guru-catalog-v1'}}};ws.documents=[row];versions.push(structuredClone(row));return json(row.id);}throw Error('Unexpected endpoint '+name);});
 page.on('request',request=>{if(request.url().startsWith(backend))backendRequests.push(request.url());});
 await page.goto('http://localhost:8787/portal/guru/index.html');await page.fill('[name=email]','mock@example.invalid');await page.fill('[name=password]','mock');await page.getByRole('button',{name:'Masuk Ruang Guru',exact:true}).click();await page.getByRole('heading',{name:'Ringkasan kerja Anda'}).waitFor();
 // Real DOM, controlled frames: shell -> fields -> tables; no network or writes.
 const phased=await page.evaluate(async()=>{
  const {mountCatalogEditor}=await import('/portal/guru/catalog-editor.js'),{createTemplate}=await import('/portal/guru/catalog.js');
  const nativeFrame=window.requestAnimationFrame,nativeFetch=window.fetch,queue=[],root=document.createElement('div'),failures=[];
  document.querySelector('#content').append(root);let calls=0,ui;
  const check=(value,message)=>{if(!value)throw Error(message);};
  const tick=()=>new Promise(resolve=>setTimeout(resolve,20));
  const options={root,row:{version:0,payload:createTemplate('prota'),assignment_id:'a'},workspace:{assignments:[],references:{}},api:{moderate(){calls++;}},onSave(){calls++;},onDirty(){calls++;},onBack(){},onError(e){failures.push(e.message);}};
  try{
   window.requestAnimationFrame=fn=>queue.push(fn);window.fetch=()=>{calls++;throw Error('unexpected fetch');};
   ui=mountCatalogEditor(options);
   check(root.querySelector('h2')&&root.querySelector('#catalog-loading').textContent.includes('lokal'),'shell absent');
   check(!root.querySelector('#catalog-form')&&!root.querySelector('#moderation'),'heavy work ran synchronously');
   const queued=queue.shift();queued();check(!root.querySelector('#catalog-form'),'frame callback blocked paint');await tick();
   check(root.querySelectorAll('[data-path^="identity."]').length===17,'identity phase incomplete');
   check(root.querySelector('#catalog-body').inert&&!root.querySelector('[data-add]'),'table phase not deferred');
   queue.shift()();await tick();
   check(root.querySelector('[data-add="units"]')&&!root.querySelector('#catalog-body').inert,'editor incomplete');
   check(!root.querySelector('#moderation'),'AI rendered eagerly');
   root.querySelector('#catalog-ai-shortcut').click();check(root.querySelector('#moderate'),'lazy AI absent');
   ui.dispose();
   ui=mountCatalogEditor(options);ui.dispose();root.textContent='replacement view';queue.shift()();await tick();check(root.textContent==='replacement view','disposed shell resurfaced');
   window.requestAnimationFrame=undefined;ui=mountCatalogEditor(options);check(!root.querySelector('#catalog-form'),'fallback was synchronous');await tick();await tick();check(root.querySelector('[data-add="units"]'),'timer fallback incomplete');ui.dispose();
   window.requestAnimationFrame=fn=>queue.push(fn);ui=mountCatalogEditor(options);root.querySelector('#catalog-ai-shortcut').click();queue.shift()();await tick();queue.shift()();await tick();check(root.querySelector('#moderate'),'early shortcut lost');ui.dispose();
   check(calls===0&&failures.length===0,'opening caused network/writes/errors');return true;
  }finally{ui?.dispose();window.requestAnimationFrame=nativeFrame;window.fetch=nativeFetch;root.remove();}
 });assert.equal(phased,true);
 const exports=async(label)=>{
  for(const [action,extension]of [['word','docx'],['excel','xlsx']]){
   const pending=page.waitForEvent('download');await page.locator('[data-action='+action+']').click();const download=await pending;assert.ok(download.suggestedFilename().endsWith('.'+extension));const bytes=await readFile(await download.path()),parts={};
   for(let pos=0;bytes.readUInt32LE(pos)===0x04034b50;){const n=bytes.readUInt16LE(pos+26),size=bytes.readUInt32LE(pos+18),start=pos+30+n,name=bytes.subarray(pos+30,start).toString(),body=bytes.subarray(start,start+size);assert.equal(crc32(body),bytes.readUInt32LE(pos+14));parts[name]=body.toString();pos=start+size;}
   assert.equal(await page.evaluate(xs=>xs.every(x=>!new DOMParser().parseFromString(x,'application/xml').querySelector('parsererror')),Object.values(parts)),true);
   const body=parts[extension==='docx'?'word/document.xml':'xl/worksheets/sheet1.xml'];assert.ok(body.includes(label));assert.ok(!body.includes('PROFIL TERBARU'));assert.ok(!body.includes('sb_publishable_mock'));if(extension==='xlsx')assert.doesNotMatch(body,/<f[ >]/);
  }
  await page.evaluate(()=>window.print=()=>window.__printed=true);await page.locator('[data-action=print]').click();assert.equal(await page.evaluate(()=>window.__printed),true);
  await page.emulateMedia({media:'print'});assert.equal(await page.locator('#print-document').isVisible(),true);assert.equal(await page.locator('#moderation').isVisible(),false);assert.equal(await page.locator('#catalog-form').isVisible(),false);const pdf=await page.pdf();assert.equal(pdf.subarray(0,4).toString(),'%PDF');await page.emulateMedia({media:'screen'});
 };
 const matrix=await page.evaluate(async()=>{const {catalogue,createTemplate}=await import('/portal/guru/catalog.js');const {structuredDocx,xlsx}=await import('/portal/guru/structured-export.js');let count=0;for(const d of catalogue)for(const grade of ['1','2','3','4','5','6']){const row={payload:createTemplate(d.id,{grade}),version:1,snapshot:{template:{...d,format:'guru-catalog-v1'}}};for(const bytes of [structuredDocx(row),xlsx(row)]){const view=new DataView(bytes.buffer);for(let pos=0;view.getUint32(pos,true)===0x04034b50;){const n=view.getUint16(pos+26,true),size=view.getUint32(pos+18,true),start=pos+30+n,text=new TextDecoder().decode(bytes.slice(start,start+size));if(new DOMParser().parseFromString(text,'application/xml').querySelector('parsererror'))throw Error('Invalid XML');pos=start+size;}count++;}}return count;});assert.equal(matrix,312);
 const library=async()=>page.getByRole('button',{name:'Pustaka dokumen',exact:true}).click();await library();assert.equal(await page.locator('[data-catalog]').count(),26);
 // Legacy editors deliberately have no AI shortcut or request panel.
 for(const kind of await page.locator('[data-new]').evaluateAll(bs=>bs.map(b=>b.dataset.new))){await page.locator('[data-new='+kind+']').click();assert.equal(await page.locator('#catalog-ai-shortcut, #moderation, #moderate').count(),0);page.once('dialog',dialog=>dialog.accept());await page.locator('[data-action=back]').click();}
 assert.match(await page.locator('#content').textContent(),/Mendukung telaah AI/);
 const shortcut=async()=>{
  await page.waitForFunction(()=>document.querySelector('#catalog-body')?.getAttribute('aria-busy')==='false');
  await page.locator('#catalog-ai-shortcut').click();
  assert.equal(await page.getByRole('button',{name:'Sempurnakan dengan AI',exact:true}).count(),2);
  assert.equal(await page.locator('#catalog-ai-shortcut').getAttribute('type'),'button');assert.equal(await page.locator('#catalog-ai-shortcut').getAttribute('aria-controls'),'moderation');
  const before={saves,moderations,payload:await page.locator('#catalog-form').evaluate(f=>[...f.querySelectorAll('input,textarea,select')].map(e=>e.value))};
  await page.evaluate(()=>{window.__scrollOptions=null;const h=document.querySelector('#moderation-title'),native=h.scrollIntoView;h.scrollIntoView=function(options){window.__scrollOptions=options;native.call(this,options);};});
  await page.locator('#catalog-ai-shortcut').focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator('#moderation-title').evaluate(h=>h===document.activeElement),true);
  await page.waitForFunction(()=>{const r=document.querySelector('#moderation-title').getBoundingClientRect();return r.top>=0&&r.bottom<innerHeight;});
  assert.equal(await page.evaluate(()=>window.__scrollOptions.behavior),width===1440?'smooth':'instant');
  await page.keyboard.press('Tab');assert.equal(await page.locator('#moderation-subject').evaluate(e=>e===document.activeElement),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual({saves,moderations,payload:await page.locator('#catalog-form').evaluate(f=>[...f.querySelectorAll('input,textarea,select')].map(e=>e.value))},before);
  assert.equal(await page.getByRole('region',{name:'Sempurnakan dengan AI · telaah draf',exact:true}).count(),1);
  assert.doesNotMatch(await page.locator('#content').textContent(),/Moderate AI/);
 };
 // All descriptors: identity, every field/table, printOnly and totals remain represented.
 for(const d of catalogue){await page.locator('[data-catalog="'+d.id+'"]').click();await shortcut();assert.equal(backendRequests.length,2);assert.equal(await page.locator('[data-path^="identity."]').count(),17);assert.equal(await page.locator('[data-path^="values."]').count(),d.fields.length);for(const t of d.tables){if(!t.printOnly){await page.locator('[data-add="'+t.key+'"]').click();assert.equal(await page.locator('[data-path^="tables.'+t.key+'."]').count(),t.columns.length);}}if(d.tables.some(t=>t.printOnly)){await page.locator('#catalog-preview').click();assert.equal(await page.locator('#print-document tbody tr').count(),30);assert.equal(await page.locator('#print-document tbody td').evaluateAll(cells=>cells.every(c=>c.textContent==='')),true);await exports('BELUM DISIMPAN');}page.once('dialog',dialog=>dialog.accept());await page.locator('#catalog-back').click();}
 await page.locator('[data-catalog="modul-ajar"]').click();await page.waitForFunction(()=>document.querySelector('#catalog-body')?.getAttribute('aria-busy')==='false');await page.locator('[data-path="values.objectives"]').fill('Tujuan lama');await page.locator('#catalog-ai-shortcut').click();await page.locator('#moderate').click();assert.equal(moderations,0);await page.selectOption('#moderation-subject','matematika');await page.check('#moderation-consent');await page.locator('#moderate').click();await page.locator('.suggestion').waitFor();assert.equal(saves,0);assert.match(await page.locator('.suggestion').textContent(),/Tujuan lama/);await page.locator('[data-reject]').click();assert.equal(await page.locator('[data-path="values.objectives"]').inputValue(),'Tujuan lama');await page.check('#moderation-consent');await page.locator('#moderate').click();await page.locator('[data-accept]').click();assert.equal(await page.locator('[data-path="values.objectives"]').inputValue(),'Tujuan usulan');assert.equal(saves,0);assert.equal(await page.locator('.suggestion').count(),0);
 // Consent alone without a subject still cannot send; shortcut preserves consent/context.
 await page.selectOption('#moderation-subject','');await page.check('#moderation-consent');const countBefore=moderations;await page.locator('#moderate').click();assert.equal(moderations,countBefore);assert.match(await page.locator('#moderation-status').textContent(),/Pilih mapel/);
 await page.selectOption('#moderation-subject','matematika');await page.locator('#moderation-context').fill('Konteks agregat');await shortcut();assert.equal(await page.locator('#moderation-consent').isChecked(),true);assert.equal(await page.locator('#moderation-context').inputValue(),'Konteks agregat');
 // Late result discarded on edit and assignment change.
 delay=150;await page.check('#moderation-consent');await page.locator('#moderate').click();await page.locator('[data-path="values.objectives"]').fill('Edit lebih baru');await page.waitForTimeout(220);assert.equal(await page.locator('.suggestion').count(),0);assert.equal(await page.locator('[data-path="values.objectives"]').inputValue(),'Edit lebih baru');delay=0;
 await page.locator('#catalog-preview').click();await exports('BELUM DISIMPAN');
 rejectSave=true;await page.locator('#save-document').click();await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Server menolak'));assert.match(await page.locator('#catalog-state').textContent(),/BELUM DISIMPAN/);rejectSave=false;await page.locator('#save-document').click();await page.waitForFunction(()=>document.querySelector('#catalog-state')?.textContent.includes('versi 1'));assert.equal(ws.documents[0].payload.values.objectives,'Edit lebih baru');
 await page.locator('#catalog-preview').click();await exports('Versi tersimpan 1');profile.payload.name='PROFIL TERBARU';
 await page.locator('#catalog-history').click();await page.locator('#return-current').waitFor();assert.equal(await page.locator('textarea').count(),0);assert.match(await page.locator('#history-preview').textContent(),/Guru privat/);assert.equal(await page.getByRole('button',{name:'Unduh Word (.docx)',exact:true}).count(),1);await exports('ARSIP IMMUTABLE versi 1');await page.locator('#return-current').click();
 await page.locator('[data-add="activities"]').click();assert.equal(await page.locator('[data-path^="tables.activities."]').count(),5);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 badSnapshot=true;await page.locator('#save-document').click();await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('belum terkonfirmasi'));assert.equal(await page.locator('#save-document').isDisabled(),true);
 delay=150;await page.locator('#catalog-ai-shortcut').click();await page.selectOption('#moderation-subject','matematika');await page.check('#moderation-consent');await page.locator('#moderate').click();await page.getByRole('button',{name:'Keluar / reset sesi',exact:true}).click();await page.waitForTimeout(220);assert.equal(await page.locator('#content').textContent(),'');assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);assert.deepEqual(errors,[]);
 await context.close();console.log('PASS private catalog MOCK Chromium '+width+': 26 descriptors, consent, projection, review/dirty-only, stale edit/logout, save rejection/snapshot block, history, responsive');
}}finally{await browser.close();}
