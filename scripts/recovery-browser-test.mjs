// Synthetic auth event fixture only; no real tokens, passwords, or personal data in output.
import assert from 'node:assert/strict';
import {readFile,readdir,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
let modulePath;
const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');
for(const dir of await readdir(cache)){
 const root=path.join(cache,dir,'node_modules','playwright');
 try{if(JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version==='1.57.0')modulePath=path.join(root,'index.mjs');}catch{}
}
assert.ok(modulePath,'Existing Playwright required');
const {chromium}=await import(pathToFileURL(modulePath).href);
const browser=await chromium.launch({headless:true,channel:'chrome'});
const diagnostic=process.argv.includes('--diagnose');
await mkdir('.vercel/screenshots',{recursive:true});
try{
 for(const width of [390,1440])for(const scenario of ['success','error','expired','signedout-error','late-initial','logout-error','missing-session','invalid-session','callback-error','update-unconfirmed']){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on('pageerror',()=>errors.push('pageerror'));
  await page.addInitScript(({scenario})=>{window.fixtureScenario=scenario;window.authTrace=[];},{scenario});
  await page.route('https://esm.sh/**',route=>route.fulfill({contentType:'text/javascript',body:`
export function createClient(){
 let session=['missing-session','callback-error'].includes(window.fixtureScenario)?null:{user:{id:'synthetic'}},callback;
 const trace=(event)=>window.authTrace.push({event,recoveryHidden:document.querySelector('#recovery').hidden,message:document.querySelector('#message').textContent});
 const emit=event=>{trace(event);callback?.(event,session);};
 window.fixtureEmit=event=>{if(event==='SIGNED_OUT')session=null;emit(event);};
 return {auth:{
 onAuthStateChange(fn){callback=fn;setTimeout(()=>emit('PASSWORD_RECOVERY'),0);return {};},
 async getSession(){if(window.fixtureScenario==='late-initial')await new Promise(r=>setTimeout(r,80));return {data:{session},error:null};},
 async getUser(){return {data:{user:window.fixtureScenario==='invalid-session'?null:session?.user||null},error:null};},
 async updateUser(){trace('UPDATE_REQUEST');await new Promise(r=>setTimeout(r,30));
 if(['expired','signedout-error'].includes(window.fixtureScenario)){session=null;emit('SIGNED_OUT');return {data:{user:null},error:{message:'Synthetic session expired'}};}
 if(window.fixtureScenario==='error')return {data:{user:null},error:{message:'Synthetic update rejected'}};
 emit('USER_UPDATED');return {data:{user:window.fixtureScenario==='update-unconfirmed'?null:session.user},error:null};},
 async signOut(){trace('LOGOUT_REQUEST');if(window.fixtureScenario==='logout-error')return {error:{message:'Synthetic logout failed'}};session=null;emit('SIGNED_OUT');return {error:null};}
 },from(){const q={select(){return q;},eq(){return q;},order(){return q;},then(resolve){return Promise.resolve({data:[],error:null}).then(resolve);}};return q;}};
}` }));
  await page.goto('http://127.0.0.1:8787/portal/ppdb.html#'+(scenario==='callback-error'?'error=access_denied&error_description=synthetic':'type=recovery'),{waitUntil:'networkidle'});
  await page.locator('#recovery').waitFor({state:'visible'});
  if(scenario==='callback-error')assert.match(await page.locator('#message').textContent(),/kedaluwarsa/);
  await page.locator('#recovery-form input').fill('Synthetic-only-password-123!');
  await page.locator('#recovery-form button').click();
  await page.waitForTimeout(250);
  // Trigger late events/load to detect erasure of the outcome.
  await page.evaluate(()=>window.fixtureEmit('INITIAL_SESSION'));
  if(['success','late-initial'].includes(scenario)){
   await page.evaluate(()=>window.fixtureEmit('PASSWORD_RECOVERY'));
   await page.evaluate(()=>document.querySelector('#refresh').click());
   await page.waitForTimeout(120);
  }
  const result=await page.evaluate(()=>{const m=document.querySelector('#message'),r=m.getBoundingClientRect();return {message:m.textContent,visible:!!(r.width&&r.height),inViewport:r.top>=0&&r.bottom<=innerHeight,recoveryVisible:!document.querySelector('#recovery').hidden,trace:window.authTrace,stored:localStorage.length+sessionStorage.length,overflow:document.documentElement.scrollWidth>innerWidth,eduLink:!!document.querySelector('#recovery-result a[href="/portal/edu/"]')};});
  console.log(JSON.stringify({width,scenario,...result}));
  if(!diagnostic){
   assert.equal(errors.length,0);assert.equal(result.stored,0);assert.equal(result.overflow,false);
   if(['missing-session','invalid-session','callback-error'].includes(scenario))assert.equal(result.trace.some(e=>e.event==='UPDATE_REQUEST'),false);
   assert.equal(result.visible,true);assert.equal(result.inViewport,true);
   if(['success','late-initial'].includes(scenario)){assert.match(result.message,/Kata sandi diperbarui/);assert.equal(result.eduLink,true);assert.equal(result.recoveryVisible,false);}
   else if(scenario==='logout-error'){assert.match(result.message,/Kata sandi diperbarui/);assert.match(result.message,/keluar/i);}
   else {assert.doesNotMatch(result.message,/Kata sandi diperbarui/);assert.match(result.message,/belum|kedaluwarsa/i);assert.equal(result.recoveryVisible,true);}
  }
  await page.screenshot({path:'.vercel/screenshots/recovery-'+width+'-'+scenario+'.png',fullPage:true});
  await page.close();
 }
}finally{await browser.close();}
