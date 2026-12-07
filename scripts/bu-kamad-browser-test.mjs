// Actual Chromium, mocked generative service: no paid/provider calls in browser matrix.
import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
let modulePath;const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');
for(const dir of await readdir(cache)){const root=path.join(cache,dir,'node_modules/playwright');try{if(JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version==='1.57.0')modulePath=path.join(root,'index.mjs');}catch{}}
assert.ok(modulePath);const {chromium}=await import(pathToFileURL(modulePath).href);
const browser=await chromium.launch({headless:true,channel:'chrome'}),base=process.env.SITE_BROWSER_URL||'http://127.0.0.1:8787',report=[];
await mkdir('.vercel/screenshots',{recursive:true});
try{for(const width of [320,390,768,1440])for(const file of ['index.html','profil.html','fasilitas.html','kegiatan.html','galeri.html','inspirasi.html','portal/index.html']){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];let behavior='normal',release;
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/portal/config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.MIM_PORTAL_CONFIG=Object.freeze({environment:"production-closed",supabaseUrl:"",publishableKey:"",privacyVersion:"fixture"});'}));
 await page.route('**/functions/v1/bu-kamad-ai',async r=>{requests.push(r.request().postDataJSON());if(behavior==='delay')await new Promise(resolve=>{release=resolve;});if(behavior==='error')return r.fulfill({status:503,json:{error:'unavailable'}});await r.fulfill({json:{reply:behavior==='xss'?'<img src=x onerror=alert(1)> [tautan](javascript:alert(1))':requests.length===1?'Satu per dua berarti satu dari dua bagian sama besar.':'Bagi satu apel menjadi dua bagian sama besar.',provider:'Groq',mode:'generative'}}).catch(()=>{});});
 await page.goto(base+'/'+file,{waitUntil:'networkidle'});
 const input=page.locator('#bkInput'),launcher=page.locator('#bkLauncher'),panel=page.locator('#bkPanel'),send=page.locator('.bk-form button'),messages=page.locator('#bkMessages');
 assert.ok(await panel.isHidden());await page.screenshot({path:'.vercel/screenshots/bu-kamad-closed-'+file.replaceAll('/','-')+'-'+width+'.png'});
 await launcher.focus();await page.keyboard.press('Enter');assert.ok(await input.evaluate(e=>e===document.activeElement));assert.equal(await panel.locator('select,.bk-suggestions,.bk-class').count(),0);
 assert.ok(await launcher.isVisible());assert.equal(await launcher.getAttribute('aria-expanded'),'true');
 assert.equal(await page.locator('#buKamadWidget').count(),1);assert.equal(await panel.locator('.bk-disclaimer').count(),0);
 assert.doesNotMatch(await panel.textContent(),/Saya asisten virtual berbasis AI|bukan Kepala Madrasah yang sebenarnya|Silakan tanyakan informasi umum madrasah|Jangan kirim data pribadi atau rahasia|Pesan dikirim ke layanan AI|riwayat di memori tab/);
 assert.equal(await panel.locator('#bkTitle').textContent(),'Bu Kamad AI');
 assert.ok(await panel.evaluate(e=>['aria-labelledby','aria-describedby'].every(a=>(e.getAttribute(a)||'').split(/\s+/).filter(Boolean).every(id=>document.getElementById(id)))));
 const layout=await panel.evaluate(e=>{const head=e.querySelector('.bk-head'),messages=e.querySelector('#bkMessages'),reset=e.querySelector('.bk-reset'),form=e.querySelector('.bk-form'),h=head.getBoundingClientRect(),m=messages.getBoundingClientRect(),r=reset.getBoundingClientRect(),f=form.getBoundingClientRect();return {adjacent:head.nextElementSibling===messages&&messages.nextElementSibling===reset&&reset.nextElementSibling===form,headGap:m.top-h.bottom,resetGap:r.top-m.bottom,formGap:f.top-r.bottom,messageHeight:m.height};});
 assert.ok(layout.adjacent&&Math.abs(layout.headGap)<1&&Math.abs(layout.resetGap)<1&&Math.abs(layout.formGap)<1&&layout.messageHeight>300,JSON.stringify(layout));
 const original=await panel.boundingBox();assert.equal(original.width,width<=600?width-16:440);assert.equal(original.height,width<=600?702:720);
 assert.equal(await panel.locator('.bk-head').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(7, 92, 67)');assert.equal(await panel.locator('.bk-head img').evaluate(e=>getComputedStyle(e).borderRadius),'50%');
 await page.screenshot({path:'.vercel/screenshots/bu-kamad-restored-a-'+file.replaceAll('/','-')+'-'+width+'.png'});
 await launcher.click();assert.ok(await panel.isHidden());await launcher.click();await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));assert.ok(await launcher.isVisible());
 const assertFit=async()=>{const p=await panel.boundingBox(),l=await launcher.boundingBox(),s=await send.boundingBox();assert.ok(p.y>=0&&p.x>=0&&p.x+p.width<=width,JSON.stringify({p,l,s}));assert.ok(p.y+p.height<=l.y,JSON.stringify({p,l}));assert.ok(s.y+s.height<=l.y);};await assertFit();
 const query=async text=>{await input.fill(text);await input.press('Enter');await page.waitForFunction(()=>!document.querySelector('.bk-form button').disabled);};
 await query('Jelaskan pecahan satu per dua');assert.match(await messages.textContent(),/dua bagian/);await query('Beri contoh memakai buah');assert.equal(requests[1].messages.length,3);assert.match(requests[1].messages[1].content,/Satu per dua/);assert.ok(!requests[1].messages.some(m=>m.role==='system'));
 const count=requests.length;await query('nama anak: Contoh Sintetis');assert.equal(requests.length,count);assert.ok(!(await messages.textContent()).includes('Contoh Sintetis'));
 behavior='xss';await query('Contoh teks aman');assert.equal(await messages.locator('img,a').count(),0);assert.match(await messages.textContent(),/<img/);
 behavior='error';await query('PPDB sudah dibuka?');assert.match(await messages.textContent(),/Referensi lokal.*AI belum terhubung/);assert.match(await messages.textContent(),/belum dibuka/);assert.match(await page.locator('#bkMode').textContent(),/Fallback lokal/);
 await page.locator('.bk-reset').click();behavior='delay';await input.fill('Jelaskan gaya');await input.press('Enter');await page.waitForFunction(()=>document.querySelector('.bk-form button').disabled);await page.waitForTimeout(100);assert.ok(await send.isDisabled());await page.locator('.bk-reset').click();release?.();await page.waitForTimeout(100);assert.equal(await messages.textContent(),'');assert.ok(await send.isEnabled());
 behavior='normal';await query('Jelaskan energi');assert.equal(requests.at(-1).messages.length,1);
 const geometry=await panel.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,sw:e.scrollWidth,cw:e.clientWidth};});assert.ok(geometry.x>=0&&geometry.y>=0&&geometry.right<=width&&geometry.bottom<=900&&geometry.sw<=geometry.cw,JSON.stringify(geometry));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:'.vercel/screenshots/bu-kamad-'+file.replaceAll('/','-')+'-'+width+'.png'});
 await page.keyboard.press('Escape');assert.ok(await panel.isHidden());assert.ok(await launcher.evaluate(e=>e===document.activeElement));await launcher.click();await page.setViewportSize({width,height:480});await page.waitForFunction(()=>document.getElementById('bkInput').getBoundingClientRect().bottom<=innerHeight);await assertFit();await page.setViewportSize({width,height:360});await page.waitForTimeout(150);await assertFit();assert.equal(errors.length,0,errors.join('\n'));assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
 // Timeout and memory expiry use virtual clock: no 52-second wall-clock wait.
 if(file==='index.html'){await page.clock.install();behavior='delay';await input.fill('Jelaskan cahaya');await input.press('Enter');await page.waitForTimeout(100);await page.clock.runFor(100500);await page.waitForFunction(()=>!document.querySelector('.bk-form button').disabled);assert.match(await page.locator('#bkMode').textContent(),/belum tersedia/);release?.();await page.clock.runFor(15*60*1000+100);assert.equal(await messages.textContent(),'');}
 report.push({width,file,mock:true,history:true,resetAbort:true,xss:true,privacy:true,geometry});console.log('PASS generative UI',width,file);await page.close();
}await writeFile('.vercel/bu-kamad-browser-report.json',JSON.stringify(report,null,2));}finally{await browser.close();}
