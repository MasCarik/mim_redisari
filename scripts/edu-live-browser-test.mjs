// Read-only real backend smoke. Never imports the mock/PPDB test runner or logs config keys.
import {readdir,readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');
let modulePath;
for(const dir of await readdir(cache)){
 const root=path.join(cache,dir,'node_modules','playwright');
 try{const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));if(pkg.version==='1.57.0')modulePath=path.join(root,'index.mjs');}catch{}
}
if(!modulePath)throw Error('Playwright 1.57.0 belum tersedia.');
const {chromium}=await import(pathToFileURL(modulePath).href);
const base=new URL(process.env.EDU_BROWSER_URL||'http://127.0.0.1:8787').origin;
const backend='https://tlouagpcnbqatvliwhwb.supabase.co';
const browser=await chromium.launch({headless:true,channel:'chrome'});
await mkdir('.vercel/screenshots',{recursive:true});
try{
 for(const width of [1440,768,390]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  const page=await context.newPage(); const errors=[],calls=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',request=>{if(request.url().startsWith(backend))calls.push(request);});
  const responsePromise=page.waitForResponse(r=>r.url()===backend+'/rest/v1/rpc/edu_catalog');
  await page.goto(base+'/edu/');
  const response=await responsePromise;
  assert.equal(response.status(),200); assert.deepEqual(await response.json(),[]);
  await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Belum ada materi terbit'));
  assert.equal(await page.locator('#items article').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const config=await page.evaluate(()=>({url:window.MIM_PORTAL_CONFIG.supabaseUrl,mode:window.MIM_PORTAL_CONFIG.environment,keyReady:/^sb_publishable_\S+$/.test(window.MIM_PORTAL_CONFIG.publishableKey)}));
  assert.deepEqual(config,{url:backend,mode:'production-closed',keyReady:true});
  assert.equal(await page.locator('meta[name=robots]').count(),0);
  await page.screenshot({path:'.vercel/screenshots/edu-live-catalog-'+width+'.png',fullPage:true});
  await page.getByRole('link',{name:'Jelajahi sumber resmi eksternal',exact:true}).click();
  assert.equal(await page.locator('a[rel="external noreferrer"]').count(),8);
  assert.deepEqual(await page.locator('main>section[id]').evaluateAll(nodes=>nodes.map(n=>n.id)),['pedoman','mi','pendukung']);
  assert.match(await page.locator('#mi').textContent(),/2020/);
  assert.match(await page.locator('#pendukung').textContent(),/bukan dasar kurikulum MI\/KBC/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.goto(base+'/edu/detail.html?id=11111111-1111-4111-8111-111111111111');
  await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('tidak ditemukan'));
  assert.equal(await page.locator('#material').isHidden(),true);
  await page.goto(base+'/edu/detail.html?id=invalid');
  await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('ID materi tidak valid'));
  await page.goto(base+'/portal/edu/');
  await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('akun existing'));
  assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
  assert.equal(await page.locator('#workspace').isHidden(),true);
  assert.equal(await page.getByRole('button',{name:'Masuk Edu',exact:true}).isEnabled(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  await page.screenshot({path:'.vercel/screenshots/edu-live-login-'+width+'.png',fullPage:true});
  assert.equal(calls.length,2);
  for(const request of calls){assert.equal(new URL(request.url()).pathname,'/rest/v1/rpc/edu_catalog');assert.equal((await request.allHeaders()).authorization,undefined);}
  assert.deepEqual(errors,[]);
  console.log('PASS real Edu '+width+': configured closed backend, catalog HTTP200 empty, missing/invalid detail safe, login/noindex, no auth/mutation/storage/overflow/JS errors.');
  await context.close();
 }
}finally{await browser.close();}
