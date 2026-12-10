// Browser smoke test against existing local preview. Screenshots stay ignored.
import {readdir,readFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');
let modulePath;
for(const dir of await readdir(cache)){
 const root=path.join(cache,dir,'node_modules','playwright');
 try{const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));if(pkg.version==='1.57.0')modulePath=path.join(root,'index.mjs');}catch{}
}
if(!modulePath)throw Error('Jalankan Playwright 1.57.0 dahulu.');
const {chromium}=await import(pathToFileURL(modulePath).href);
export {chromium};
const browser=await chromium.launch({headless:true,channel:'chrome'});
await mkdir('.vercel/screenshots',{recursive:true});
try{
 for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844]]){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.PPDB_BROWSER_URL || 'http://127.0.0.1:8787/portal/ppdb.html',{waitUntil:'networkidle'});
  const state=await page.evaluate(()=>({
   text:document.querySelector('#connection').textContent,
   authDisabled:[...document.querySelectorAll('#auth-form button')].every(b=>b.disabled),
   formHidden:document.querySelector('#application-card').hidden,
   adminHidden:document.querySelector('#period-admin').hidden,
   overflow:document.documentElement.scrollWidth>innerWidth,
   stored:localStorage.length+sessionStorage.length
  }));
  const mode=await page.evaluate(()=>window.MIM_PORTAL_CONFIG.environment);
  const closed=mode==='production-closed';
  const ready=mode==='production-open' ? state.text.includes('PPDB terbuka') && await page.locator('#signup').isEnabled() : closed ? state.text.includes('Pendaftaran belum tersedia') && await page.locator('#signup').isHidden() : state.text.includes('Mode pratinjau') && state.authDisabled;
  if(!ready||!state.formHidden||!state.adminHidden||state.overflow||state.stored||errors.length)throw Error(name+': smoke gagal '+JSON.stringify({state,errors}));
  await page.goto(new URL('panduan.html', page.url()).href,{waitUntil:'networkidle'});
  await page.selectOption('#demo-status','revision');
  if(!(await page.locator('#demo-title').textContent()).includes('perbaikan'))throw Error('Simulasi tidak diperbarui');
  await page.screenshot({path:'.vercel/screenshots/ppdb-'+name+'.png',fullPage:true});
  console.log('PASS browser '+name+': '+mode+' aman, tanpa overflow/error/storage, simulasi interaktif.');
  await page.close();
 }
}finally{await browser.close();}
