// Investigation only: local assets + synthetic Auth/RPC. No live network or database.
// Run: node scripts/guru-library-investigation-browser-test.mjs
// Compare parent: node scripts/guru-library-investigation-browser-test.mjs --revision=bbaa562
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {blank,validate} from '../portal/guru/model.js';
import {catalogue,createTemplate,validateTemplate} from '../portal/guru/catalog.js';
const revision=process.argv.find(a=>a.startsWith('--revision='))?.split('=')[1];
const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');let modulePath;
for(const dir of await readdir(cache)){const root=path.join(cache,dir,'node_modules','playwright');try{if(JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version==='1.57.0')modulePath=path.join(root,'index.mjs');}catch{}}
assert.ok(modulePath,'Playwright 1.57.0 diperlukan');
const {chromium}=await import(pathToFileURL(modulePath).href),browser=await chromium.launch({headless:true,channel:'chrome'});
const backend='https://abcdefghijklmnopqrst.supabase.co',owner='11111111-1111-4111-8111-111111111111',pid='22222222-2222-4222-8222-222222222222',aid='33333333-3333-4333-8333-333333333333';
const meta={owner_id:owner,version:1,created_at:'2026-12-09T00:00:00Z',updated_at:'2026-12-09T00:00:00Z'};
const profile={...meta,id:pid,payload:{name:'Guru sintetis',number:'',school:'Madrasah sintetis'}},assignment={...meta,id:aid,profile_id:pid,payload:{profile_id:pid,year:'2026/2027',semester:'1',grade:'3',subject:'Matematika',group:'A',label:'Sintetis'}};
const references={version:1,sha256:'synthetic',payload:{sources:[],limits:[]}};
function document(payload,index){const descriptor=catalogue.find(d=>d.id===payload?.template_id);return {...meta,id:'44444444-4444-4444-8444-'+String(index+1).padStart(12,'0'),assignment_id:aid,status:'draft',payload,snapshot:{profile,assignment,references,template:descriptor?{...descriptor,status:'draft',format:'guru-catalog-v1'}:{version:1,kind:payload?.kind??null,status:'draft',format:'guru-document-v1'}}};}
const valid=[...Object.keys({perencanaan:1,jurnal:1,asesmen:1,refleksi:1}).map(kind=>({...blank(kind),title:'Tersimpan '+kind})),...catalogue.map(d=>createTemplate(d.id,assignment.payload,profile.payload))];
for(const p of valid)p.template_id?validateTemplate(p):validate('document',p);
const brokenCatalog={...createTemplate('prota',assignment.payload,profile.payload),values:{basis:'Isi katalog <img src=x onerror=alert(1)>',adjustment:42},tables:{units:[{unit:'Unit asli',objective:'Tujuan asli',semester1:'2',semester2:'3',total:'999'}]}};
const fixtures=[['SQL-valid-mixed',valid,true],['SQL-empty',[],true],['legacy-null-field',[{...blank('jurnal'),title:'Legacy null',objectives:null}],false],['legacy-array-field',[{...blank('jurnal'),title:'Legacy array',objectives:[],actual:'Aktual asli <img src=x onerror=alert(1)>'}],false],['legacy-null-payload',[null],false],['legacy-array-payload',[[]],false],['catalog-malformed',[brokenCatalog],false],['catalog-unsupported-version',[{...brokenCatalog,template_version:999}],false],['catalog-bad-snapshot',[createTemplate('prota',assignment.payload,profile.payload)],true]];
fixtures.push(['conflict-isolation',[valid[0],valid[1]],true],['catalog-unknown-template',[{...brokenCatalog,template_id:'unknown'}],false]);
try{
 for(const [name,payloads,sqlValid] of fixtures){
  await test(name,async()=>{
   const context=await browser.newContext(),page=await context.newPage(),errors=[],calls=[],diagnostics=[];
   page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push({message:e.message,stack:e.stack}));page.on('dialog',d=>d.accept());
   const ws={member:true,profiles:[profile],assignments:[assignment],documents:payloads.map(document),references};
   if(name==='catalog-bad-snapshot')delete ws.documents[0].snapshot.template;
   const originals=structuredClone(ws.documents),expectedCalls=['token','guru_workspace'];let allowSave=false;
   await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin===backend){const endpoint=url.pathname.split('/').pop();calls.push(endpoint);
     if(endpoint==='guru_save_document'){
      assert.ok(allowSave,'Only explicit save may write');allowSave=false;
      if(name==='conflict-isolation')return route.fulfill({status:409,contentType:'application/json',body:'{"code":"PT409"}'});
      const args=route.request().postDataJSON();assert.equal(args.p_id,null);assert.equal(args.p_version,0);assert.equal(args.p_assignment,aid);
      args.p_payload.template_id?validateTemplate(args.p_payload):validate('document',args.p_payload);
      assert.equal(Object.hasOwn(args.p_payload,'recovery'),false);
      const saved=document(args.p_payload,99);ws.documents.push(saved);
      return route.fulfill({contentType:'application/json',body:JSON.stringify(saved.id)});
     }
     assert.ok(['token','guru_workspace','logout'].includes(endpoint),'No moderation allowed');return route.fulfill({contentType:'application/json',body:JSON.stringify(endpoint==='token'?{access_token:'mock',refresh_token:'mock',expires_in:3600}:endpoint==='guru_workspace'?ws:{})});}
    if(url.origin!=='http://localhost:8787')return route.abort();
    if(url.pathname==='/portal/config.js')return route.fulfill({contentType:'application/javascript',body:'window.MIM_PORTAL_CONFIG='+JSON.stringify({supabaseUrl:backend,publishableKey:'sb_publishable_mock'})});
    const file=url.pathname.slice(1);let body;try{body=revision&&file.startsWith('portal/guru/')&&file.endsWith('.js')?execFileSync('git',['show',revision+':'+file]):await readFile(file);}catch{return route.fulfill({status:404,body:''});}
    return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'application/octet-stream',body});
   });
   let failure;
   try{
    await page.goto('http://localhost:8787/portal/guru/index.html');await page.fill('[name=email]','mock@example.invalid');await page.fill('[name=password]','mock');await page.getByRole('button',{name:'Masuk Ruang Guru',exact:true}).click();
    await page.waitForFunction(()=>!document.querySelector('#workspace').hidden&&document.querySelector('#notice').textContent!=='Memeriksa akses privat…');
    diagnostics.push({stage:'login',dashboard:await page.getByRole('heading',{name:'Ringkasan kerja Anda'}).count(),notice:await page.locator('#notice').textContent()});
    for(const entry of ['tab','dashboard']){
     if(entry==='dashboard'){await page.getByRole('button',{name:'Ringkasan',exact:true}).click();const link=page.getByRole('button',{name:'Buka pustaka dokumen',exact:true});if(!await link.count()){diagnostics.push({entry,missingDashboardLink:true});continue;}await link.click();}
     else await page.getByRole('button',{name:'Pustaka dokumen',exact:true}).click();
     diagnostics.push({entry,cards:await page.locator('[data-open]').count(),heading:await page.getByRole('heading',{name:'Pustaka dokumen',exact:true}).count()});
     if(sqlValid){assert.equal(await page.locator('[data-open]').count(),payloads.length);
      for(const [key,value] of [['year','2026/2027'],['semester','1'],['grade','3'],['status','draft']]){await page.selectOption('[data-filter="'+key+'"]',value);assert.equal(await page.locator('[data-open]').count(),payloads.length);await page.selectOption('[data-filter="'+key+'"]','');}
      for(const kind of ['perencanaan','jurnal','asesmen','refleksi']){await page.selectOption('[data-filter=kind]',kind);assert.equal(await page.locator('[data-open]').count(),payloads.filter(p=>p.kind===kind).length);}await page.selectOption('[data-filter=kind]','');
      for(let i=0;i<payloads.length;i++){
      await page.locator('[data-open="'+i+'"]').click();const catalog=!!payloads[i]?.template_id;
      if(catalog){await page.locator('#catalog-form').waitFor();if(await page.locator('#catalog-body').count())await page.waitForFunction(()=>document.querySelector('#catalog-body')?.getAttribute('aria-busy')==='false');}
      assert.equal(await page.locator(catalog?'#catalog-form':'#document-form').count(),1);assert.equal(await page.locator(catalog?'[data-path="title"]':'[name=title]').inputValue(),payloads[i].title);
      if(name==='conflict-isolation'){
       if(i===0&&entry==='tab'){
        allowSave=true;expectedCalls.push('guru_save_document');await page.click('#save-document');
        await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Versi berubah'));
       }
       assert.equal(await page.locator('#save-document').isDisabled(),i===0,'Conflict only blocks its source document');
      }
      if(name==='catalog-bad-snapshot'){
       assert.equal(await page.locator('#save-document').isDisabled(),true);
       await page.click('#catalog-preview');assert.match(await page.locator('#catalog-paper').textContent(),/Ekspor diblokir/);
       await page.fill('[data-path="title"]','Edit lokal tetap tersedia');
      }
      await page.locator(catalog?'#catalog-back':'[data-action=back]').click();
     }
     if(name==='conflict-isolation'){
      await page.locator('[data-new=jurnal]').click();assert.equal(await page.locator('#save-document').isEnabled(),true,'New drafts are not globally blocked');
      await page.locator('[data-action=back]').click();
     }}else if(await page.locator('[data-open]').count()){
      const card=page.locator('[data-open]').first();assert.equal(await card.isEnabled(),true);await card.click();diagnostics.push({entry,openedLegacyForm:await page.locator('#document-form').count(),notice:await page.locator('#notice').textContent(),unsupportedCards:await page.locator('[data-unsupported]').count()});
      if(name==='legacy-null-field'){
       assert.equal(await page.locator('#document-form').count(),1,'Legacy null field tetap boleh membuka editor');
       assert.equal(await page.locator('#notice').textContent(),'');
       assert.equal(await page.locator('[data-unsupported]').count(),0);
       await page.locator('[data-action=back]').click();
      }else{
       assert.equal(await page.getByRole('heading',{name:'Pemulihan dokumen',exact:true}).count(),1);
       assert.deepEqual(JSON.parse(await page.locator('#recovery-source pre').textContent()),originals[0]);
       await page.click('#recovery-create');
       const catalog=name.startsWith('catalog-');
       if(catalog)await page.waitForFunction(()=>document.querySelector('#catalog-body')?.getAttribute('aria-busy')==='false');
       assert.equal(await page.locator(catalog?'#catalog-form':'#document-form').count(),1);
       assert.equal(await page.locator('#save-document').isEnabled(),true);
       assert.equal(await page.locator(catalog?'#catalog-history':'[data-action=history]').count(),0,'Recovery has no source ID');
       if(catalog){assert.equal(await page.locator('[data-path="values.basis"]').inputValue(),brokenCatalog.values.basis);assert.equal(await page.locator('[data-path="tables.units.0.total"]').inputValue(),'5');}
       else if(name==='legacy-array-field')assert.equal(await page.locator('[name=actual]').inputValue(),payloads[0].actual);
       else assert.match(await page.locator('#recovery-source').textContent(),/Tidak ada isi yang dipulihkan/);
       assert.equal(await page.locator('#recovery-source img').count(),0,'Original is safe text, not HTML');
       await page.fill(catalog?'[data-path="title"]':'[name=title]','Draf pemulihan diedit');
       assert.match(await page.locator(catalog?'#catalog-state':'#state').textContent(),/BELUM DISIMPAN/);
       assert.deepEqual(JSON.parse(await page.locator('#recovery-source pre').textContent()),originals[0]);
       assert.deepEqual(calls,['token','guru_workspace'],'Recovery and edits never write or call AI');
       await page.locator(catalog?'#catalog-back':'[data-action=back]').click();
       assert.equal(await page.locator('[data-open]').count(),1);
      }
     }
    }
    assert.deepEqual(ws.documents,originals,'Source workspace unchanged');
    assert.deepEqual(calls,expectedCalls);
    if(!sqlValid&&name!=='legacy-null-field'){
     await page.locator('[data-open]').first().click();await page.click('#recovery-create');
     const catalog=name.startsWith('catalog-');
     if(catalog)await page.waitForFunction(()=>document.querySelector('#catalog-body')?.getAttribute('aria-busy')==='false');
     await page.fill(catalog?'[data-path="title"]':'[name=title]','Simpan draf BARU eksplisit');
     allowSave=true;await page.click('#save-document');
     await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('server'));
     assert.deepEqual(calls,[...expectedCalls,'guru_save_document','guru_workspace']);
     assert.deepEqual(ws.documents.slice(0,originals.length),originals,'Explicit recovery save does not overwrite source');
     assert.equal(ws.documents.length,originals.length+1);
    }
    assert.deepEqual(errors,[],'Pustaka tidak boleh terhenti oleh satu nilai legacy');
    assert.equal(diagnostics[0].dashboard,1,'Dashboard tetap dapat dirender');
    assert.ok(diagnostics.filter(d=>d.entry).every(d=>!d.missingDashboardLink),'Tautan dashboard tersedia');
   }catch(error){failure=error;}finally{
    console.log(JSON.stringify({fixture:name,revision:revision||'HEAD',sqlValid,documents:payloads.length,diagnostics,errors,calls}));await context.close();
   }
   if(failure)throw failure;
  });
 }
}finally{await browser.close();}
