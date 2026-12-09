// Synthetic mock only: no real auth, teacher data, database writes or live provider.
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');let modulePath;
for(const dir of await readdir(cache)){const root=path.join(cache,dir,'node_modules','playwright');try{if(JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version==='1.57.0')modulePath=path.join(root,'index.mjs');}catch{}}
const {chromium}=await import(pathToFileURL(modulePath).href),browser=await chromium.launch({headless:true,channel:'chrome'});
const profile={id:'p',payload:{name:'Guru sintetis',number:'',school:'Madrasah sintetis'}};
const assignment={id:'a',payload:{profile_id:'p',year:'2026',semester:'1',grade:'3',subject:'Matematika',group:'A',label:'Sintetis'}};
const fixtures=[['canonical',{},{}],...['I','1A','Kelas1','', '7'].map(grade=>['grade-'+(grade||'empty'),{grade},{}]),['extra-assignment',{extra:'legacy'},{}],['extra-profile',{}, {extra:'legacy'}],['long-number',{}, {number:'1'.repeat(65)}],['invalid-field',{semester:null},{}],['no-profile',{},null],['zero',null,null],['invalid-first-valid-second',{grade:'I'},{},true]];
try{for(const [name,a,p,second] of fixtures){const context=await browser.newContext(),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const ws={member:true,profiles:p===null?[]:[{...profile,payload:{...profile.payload,...p}}],assignments:a===null?[]:[{...assignment,payload:{...assignment.payload,...a}},...(second?[{...assignment,id:'b'}]:[])],documents:[],references:{payload:{sources:[]}}};
 await context.route('http://localhost:8787/**',async r=>{const url=new URL(r.request().url());if(url.pathname==='/portal/config.js')return r.fulfill({contentType:'application/javascript',body:'window.MIM_PORTAL_CONFIG='+JSON.stringify({supabaseUrl:'https://abcdefghijklmnopqrst.supabase.co',publishableKey:'sb_publishable_mock'})});const file=url.pathname.slice(1);try{await r.fulfill({contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html',body:await readFile(file)});}catch{await r.fulfill({status:404,body:''});}});
 await context.route('https://abcdefghijklmnopqrst.supabase.co/**',r=>{const name=new URL(r.request().url()).pathname.split('/').pop();assert.ok(['token','guru_workspace','logout'].includes(name),'Unexpected write/network '+name);return r.fulfill({contentType:'application/json',body:JSON.stringify(name==='token'?{access_token:'mock',refresh_token:'mock',expires_in:3600}:name==='guru_workspace'?ws:{})});});
 await page.goto('http://localhost:8787/portal/guru/index.html');await page.fill('[name=email]','synthetic@example.invalid');await page.fill('[name=password]','mock');await page.getByRole('button',{name:'Masuk Ruang Guru',exact:true}).click();await page.getByRole('heading',{name:'Ringkasan kerja Anda'}).waitFor();
 await page.getByRole('button',{name:'Pustaka dokumen',exact:true}).click();const ids=await page.locator('[data-catalog]').evaluateAll(bs=>bs.map(b=>b.dataset.catalog));let opened=0,disabled=0;const notices=new Set();
 const original=JSON.stringify(ws);
 for(const id of ids){
  if(second)await page.selectOption('#catalog-start-assignment','b');
  const b=page.locator('[data-catalog="'+id+'"]');assert.equal(await b.getAttribute('type'),'button');assert.equal(await b.isDisabled(),false);await b.click();
  if(p===null){assert.equal(await page.locator('#catalog-form').count(),0);assert.match(await page.locator('#catalog-start-status').textContent(),/Lengkapi profil dan penugasan/);assert.equal(await page.locator('[data-catalog-identity]').count(),1);continue;}
  if(name!=='canonical'&&!second){
   assert.equal(await page.locator('#catalog-form').count(),0);assert.equal(await page.locator('#catalog-setup').count(),1);
   if(name.startsWith('grade-'))assert.equal(await page.locator('#catalog-setup [name=grade]').inputValue(),'');
   await page.selectOption('#catalog-setup [name=grade]','2');
   if(name==='long-number'){assert.equal((await page.locator('#catalog-setup [name=number]').inputValue()).length,65);await page.locator('#catalog-setup [name=number]').fill('');}
   if(name==='invalid-field')await page.locator('#catalog-setup [name=semester]').fill('2');
   await page.check('#catalog-setup [name=confirmed]');await page.locator('#catalog-setup button[type=submit]').click();
  }
  await page.locator('#catalog-form').waitFor();opened++;
  const grade=await page.locator('[data-path="identity.grade"]').inputValue();assert.equal(grade,name==='canonical'||second?'3':'2');
  assert.equal(await page.locator('[data-path="identity.phase"]').inputValue(),grade==='3'?'B':'A');
  if(second){
   await page.locator('[data-path="values.'+(await page.locator('[data-path^="values."]').first().getAttribute('data-path')).split('.')[1]+'"]').fill('Isi tetap');
   await page.selectOption('#catalog-assignment','a');assert.equal(await page.locator('#catalog-assignment').inputValue(),'b');assert.equal(await page.locator('[data-path="identity.grade"]').inputValue(),'3');
   await page.selectOption('#catalog-setup [name=grade]','6');await page.check('#catalog-setup [name=confirmed]');await page.locator('#catalog-setup button[type=submit]').click();
   assert.equal(await page.locator('#catalog-assignment').inputValue(),'a');assert.equal(await page.locator('[data-path="identity.grade"]').inputValue(),'6');assert.equal(await page.locator('[data-path="identity.phase"]').inputValue(),'C');assert.equal(await page.locator('[data-path^="values."]').first().inputValue(),'Isi tetap');
  }
  page.once('dialog',d=>d.accept());await page.locator('#catalog-back').click();
 }
 assert.equal(opened,p===null?0:26);assert.equal(JSON.stringify(ws),original,'No workspace mutation');
 if(p===null){await page.locator('[data-catalog-identity]').click();await page.getByRole('heading',{name:'Profil & penugasan privat'}).waitFor();}
 console.log(JSON.stringify({fixture:name,opened,prerequisiteAction:p===null,uncaught:errors}));assert.deepEqual(errors,[]);await context.close();
}}finally{await browser.close();}
