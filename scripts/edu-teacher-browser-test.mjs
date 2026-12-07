// Synthetic authorization only; never loads private production content.
import {chromium} from './ppdb-browser-test.mjs';
import assert from 'node:assert/strict';
import {defaultCurriculum} from '../edu/curriculum.js';
const base='http://127.0.0.1:8787',backend='https://abcdefghijklmnopqrst.supabase.co';
const owner='22222222-2222-4222-8222-222222222222';
const rows=['1','2','3','4','5','6'].map(grade=>({id:`11111111-1111-4111-8111-11111111111${grade}`,author_id:owner,version:1,state:'draft',reviewer_id:null,reviewed_version:null,editorial_notes:'Synthetic unreviewed notes',curriculum:{...defaultCurriculum(),phase:({1:'A',2:'A',3:'B',4:'B',5:'C',6:'C'})[grade]},payload:{title:'Paket sintetis '+grade,objectives:'Tujuan sintetis',grade,theme:'akhlak',kind:'sumber-ajar',tools:'Alat sintetis',steps:'Langkah dan LKPD sintetis',assessment:'Kunci rubrik sintetis',adaptation:'Adaptasi sintetis',sources:'Sumber sintetis bukan izin',author:'Atribusi sintetis tetap',license:''}}));
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{for(const width of [390,768,1440]){
 const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[],bodies=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/portal/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.MIM_PORTAL_CONFIG='+JSON.stringify({supabaseUrl:backend,publishableKey:'sb_publishable_test'})}));
 await context.route(backend+'/**',r=>{
  const p=new URL(r.request().url()).pathname;bodies.push(r.request().postData()||'');
  const json=x=>r.fulfill({contentType:'application/json',body:JSON.stringify(x)});
  if(p.endsWith('/token'))return json({access_token:'synthetic-access',refresh_token:'synthetic-refresh',expires_in:3600});
  if(p.endsWith('/edu_workspace'))return json({user_id:owner,roles:['edu_author'],items:rows});
  if(p.endsWith('/logout'))return r.fulfill({status:204});
  throw Error('Unexpected synthetic endpoint');
 });
 await page.goto(base+'/portal/edu/?kelas=6');assert.equal(await page.locator('#workspace').isHidden(),true);
 const login=async()=>{await page.fill('[name=email]','test@example.invalid');await page.fill('[name=password]','test');await page.getByRole('button',{name:'Masuk Edu',exact:true}).click();await page.locator('#workspace:visible').waitFor();};
 await login();
 assert.equal(await page.locator('[data-grade="6"]').getAttribute('aria-pressed'),'true');
 assert.match(await page.locator('#items').textContent(),/Paket sintetis 6/);
 for(const grade of ['1','2','3','4','5','6']){
  await page.locator('[data-grade="'+grade+'"]').click();assert.equal(await page.locator('#items article').count(),1);
  assert.match(await page.locator('#items').textContent(),new RegExp('Paket sintetis '+grade));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 }
 await page.getByRole('button',{name:'Pratinjau / cetak paket privat',exact:true}).click();
 assert.equal(await page.locator('#workspace').isHidden(),true);
 assert.match(await page.locator('.copy-identity').textContent(),/belum diisi/);
 for(const name of ['Guru pertama','<img src=x onerror=alert(1)> Guru kedua']){
  await page.fill('[name=copy_teacher]',name);await page.getByRole('button',{name:'Terapkan / ganti identitas'}).click();
  assert.ok((await page.locator('.copy-identity').textContent()).includes(name));
  assert.equal(await page.locator('#private-preview img').count(),0);
 }
 await page.evaluate(()=>window.print=()=>{window.__printed=document.body.classList.contains('printing-private');});
 await page.getByRole('button',{name:'Cetak paket privat',exact:true}).click();assert.equal(await page.evaluate(()=>window.__printed),true);
 await page.emulateMedia({media:'print'});await page.evaluate(()=>document.body.classList.add('printing-private'));
 assert.equal(await page.locator('.identity-form').isHidden(),true);assert.equal(await page.locator('.copy-identity').isVisible(),true);
 assert.match(await page.locator('#private-preview').textContent(),/PRIVAT.*draft.*versi 1/);assert.match(await page.locator('#private-preview').textContent(),/Atribusi sintetis tetap/);
 assert.equal(await page.locator('.teacher-panel').count(),1);
 assert.equal(await page.locator('.preview-navigation button').count(),1);
 assert.match(await page.locator('.teacher-panel').textContent(),/Media interaktif belum tersedia/);
 await page.locator('.teacher-panel summary').click();
 assert.match(await page.locator('.teacher-panel').textContent(),/Kunci rubrik sintetis/);
 assert.equal(await page.locator('[name=print_mode]').inputValue(),'teacher');
 await page.pdf({path:'.vercel/screenshots/teacher-copy-synthetic-'+width+'.pdf'});
 await page.evaluate(()=>document.body.classList.remove('printing-private'));await page.emulateMedia({media:'screen'});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:'.vercel/screenshots/teacher-copy-synthetic-'+width+'.png',fullPage:true});
 assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
 assert.ok(bodies.every(b=>!b.includes('Guru pertama')&&!b.includes('Guru kedua')));
 await page.getByRole('button',{name:'Reset identitas'}).click();assert.match(await page.locator('.copy-identity').textContent(),/belum diisi/);
 await page.fill('[name=copy_teacher]','Harus hilang');await page.getByRole('button',{name:'Keluar',exact:true}).click();await page.locator('#auth:visible').waitFor();
 assert.equal(await page.locator('#private-preview').textContent(),'');await login();await page.getByRole('button',{name:'Pratinjau / cetak paket privat',exact:true}).click();
 assert.equal(await page.inputValue('[name=copy_teacher]'),'');
 assert.ok(!page.url().includes('Guru'));assert.deepEqual(errors,[]);
 await context.close();console.log('PASS simulated teacher classes/identity twice/print/reset/logout '+width);
}}finally{await browser.close();}
