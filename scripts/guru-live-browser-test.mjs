// Real Chromium + MIM Auth/RPC. Fixture lifecycle belongs to guru-auth-http-test.
// No trace, screenshot, credential persistence, or backend interception.
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
export async function runBrowser({base,publicKey,user,rpc,check}){
 const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');let modulePath;
 for(const dir of await readdir(cache)){const root=path.join(cache,dir,'node_modules','playwright');try{if(JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version==='1.57.0')modulePath=path.join(root,'index.mjs');}catch{}}
 if(!modulePath)throw Error('Browser tooling unavailable');
 const {chromium}=await import(pathToFileURL(modulePath).href),browser=await chromium.launch({headless:true,channel:'chrome'});
 try{for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage();page.setDefaultTimeout(15000);
  let pageErrors=0,conflicts=0,saves=0;
  page.on('pageerror',()=>pageErrors++);
  page.on('response',r=>{if(r.url()===base+'/rest/v1/rpc/guru_save_document'){saves++;if(r.status()===409)conflicts++;}});
  // Only local static source/config is served here. ALL remote Auth/RPC are real network.
  await context.route('http://127.0.0.1:8787/portal/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.MIM_PORTAL_CONFIG='+JSON.stringify({supabaseUrl:base,publishableKey:publicKey})}));
  await context.route('http://127.0.0.1:8787/portal/guru/**',async r=>{const pathname=new URL(r.request().url()).pathname;const file=pathname.endsWith('/')?pathname+'index.html':pathname;assert.match(file,/^\/portal\/guru\/[a-z.-]+$/);await r.fulfill({contentType:file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'application/javascript',body:await readFile(file.slice(1))});});
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  const login=async()=>{await page.fill('[name=email]',user.email);await page.fill('[name=password]',user.password);await click('Masuk Ruang Guru');await page.getByRole('heading',{name:'Ringkasan kerja Anda'}).waitFor();};
  try{
   await page.goto('http://127.0.0.1:8787/portal/guru/');await login();
   await click('Pustaka dokumen');await page.locator('[data-new=jurnal]').click();const title='SYNTHETIC browser '+width;
   await page.fill('[name=title]',title);await page.fill('[name=actual]','Catatan agregat sintetis browser');await click('Simpan versi');await page.waitForFunction(()=>document.querySelector('#state')?.textContent.includes('versi 1'));
   let ws=await rpc('guru_workspace',{},user.token);let row=ws.data.documents.find(d=>d.payload.title===title);check(ws.ok&&row?.version===1&&row.snapshot.references.version===1,'browser actual save');
   await page.reload();check(await page.locator('#auth').isVisible(),'browser reload clears session');await login();await click('Pustaka dokumen');await page.locator('.document-card').filter({hasText:title}).getByRole('button',{name:'Buka dokumen',exact:true}).click();check(await page.inputValue('[name=actual]')==='Catatan agregat sintetis browser','browser real reopen');
   const changed=await rpc('guru_save_document',{p_id:row.id,p_version:1,p_assignment:row.assignment_id,p_payload:{...row.payload,reflection:'Server synthetic revision'}},user.token);check(changed.ok,'browser external concurrent save');
   await page.fill('[name=reflection]','Local stale synthetic revision');await click('Simpan versi');await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Versi berubah'));check(conflicts===1&&saves===2,'browser HTTP 409 no retry');check(await page.locator('#save-document').isDisabled(),'browser stale blocked');check(await page.inputValue('[name=reflection]')==='Local stale synthetic revision','browser local text retained');
   page.once('dialog',d=>d.accept());await click('Muat ulang workspace');await page.getByRole('heading',{name:'Pustaka dokumen',exact:true}).waitFor();await page.locator('.document-card').filter({hasText:title}).getByRole('button',{name:'Buka dokumen',exact:true}).click();check(await page.inputValue('[name=reflection]')==='Server synthetic revision','browser conflict resolution server reopen');
   const h=await rpc('guru_history',{p_id:row.id},user.token);check(h.ok&&h.data.length===2&&h.data[0].payload.reflection==='','browser immutable history conflict no mutation');
   check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'browser no overflow');check(await page.evaluate(()=>localStorage.length+sessionStorage.length)===0,'browser no persisted tokens');check(pageErrors===0,'browser no page errors');await click('Keluar / reset sesi');check(await page.locator('#workspace').isHidden(),'browser logout');
   console.log('PASS Chromium REAL Guru '+width+': Auth/save/relogin/reopen/concurrent HTTP409/history/logout/storage/overflow');
  }finally{await context.close();}
 }}finally{await browser.close();}
}
