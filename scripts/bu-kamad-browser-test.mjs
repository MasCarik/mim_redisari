// Real Chromium UI with a public-only configuration fixture; no private DB requests.
import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {knowledge} from '../assets/bu-kamad-knowledge.js';
let modulePath;const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');
for(const dir of await readdir(cache)){const root=path.join(cache,dir,'node_modules/playwright');try{if(JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version==='1.57.0')modulePath=path.join(root,'index.mjs');}catch{}}
assert.ok(modulePath);const {chromium}=await import(pathToFileURL(modulePath).href);
const browser=await chromium.launch({headless:true,channel:'chrome'});
const base=process.env.SITE_BROWSER_URL||'http://127.0.0.1:8787',report=[];
await mkdir('.vercel/screenshots',{recursive:true});
try{
 for(const width of [320,390,768,1440])for(const file of ['index.html','profil.html','fasilitas.html','kegiatan.html','galeri.html','inspirasi.html','portal/index.html']){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[],chatRequests=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/portal/config.js',route=>route.fulfill({contentType:'text/javascript',body:'window.MIM_PORTAL_CONFIG=Object.freeze({environment:"production-closed",supabaseUrl:"",publishableKey:"",privacyVersion:"fixture"});'}));
  await page.goto(base+'/'+file,{waitUntil:'networkidle'});
  page.on('request',r=>{if(['fetch','xhr'].includes(r.resourceType()))chatRequests.push(r.url());});
  const launcher=page.locator('#bkLauncher'),panel=page.locator('#bkPanel'),input=page.locator('#bkInput');
  assert.ok(await panel.isHidden());await launcher.focus();await page.keyboard.press('Enter');assert.equal(await launcher.getAttribute('aria-expanded'),'true');assert.ok(await input.evaluate(e=>e===document.activeElement));
  assert.match(await panel.textContent(),/bukan AI generatif/);
  await input.fill('PPDB sudah dibuka?');await input.press('Enter');assert.match(await page.locator('#bkMessages').textContent(),/belum dibuka/);
  await input.fill('lupa sandi');await input.press('Enter');assert.match(await page.locator('#bkMessages').textContent(),/minimal 12/);
  await input.fill('guru kelas 6');await input.press('Enter');await page.locator('.bk-class select').selectOption('6');assert.equal(await page.locator('.bk-class a').getAttribute('href'),'/portal/edu/?kelas=6');
  await input.fill('nama anak: Contoh Sintetis');await input.press('Enter');assert.ok(!(await page.locator('#bkMessages').textContent()).includes('Contoh Sintetis'));
  await input.fill('<img src=x onerror=alert(1)>');await input.press('Enter');assert.equal(await page.locator('#bkMessages img').count(),0);
  await input.fill('berapa suhu planet mars');await input.press('Enter');assert.match(await page.locator('#bkMessages').textContent(),/Belum ada jawaban terverifikasi/);
  const geometry=await panel.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,sw:e.scrollWidth,cw:e.clientWidth};});assert.ok(geometry.x>=0&&geometry.y>=0&&geometry.right<=width&&geometry.bottom<=900&&geometry.sw<=geometry.cw,JSON.stringify(geometry));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:'.vercel/screenshots/bu-kamad-'+file.replaceAll('/','-')+'-'+width+'.png'});
  await page.locator('.bk-reset').click();assert.equal(await page.locator('#bkMessages').textContent(),'');
  await page.keyboard.press('Escape');assert.ok(await panel.isHidden());assert.equal(await launcher.getAttribute('aria-expanded'),'false');assert.ok(await launcher.evaluate(e=>e===document.activeElement));
  await launcher.click();await page.setViewportSize({width,height:480});await page.waitForFunction(()=>{const r=document.getElementById('bkInput').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;});assert.ok(await input.evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}),'Input must fit short/keyboard-like viewport');
  await page.locator('.bk-head button').click();assert.equal(errors.length,0,errors.join('\n'));assert.equal(chatRequests.length,0,'Chat must not make requests');
  assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  report.push({width,file,errors:0,chatRequests:0,geometry});console.log('PASS assistant',width,file);await page.close();
 }
 const page=await browser.newPage();
 for(const url of new Set(knowledge.flatMap(k=>k.links.map(l=>l[1])))){const response=await page.request.get(base+url);assert.equal(response.status(),200,url);const hash=new URL(base+url).hash;if(hash){await page.goto(base+url);assert.equal(await page.locator(hash).count(),1,url);}}
 await writeFile('.vercel/bu-kamad-browser-report.json',JSON.stringify(report,null,2));
}finally{await browser.close();}
