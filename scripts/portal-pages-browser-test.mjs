import assert from 'node:assert/strict';
import {chromium} from './ppdb-browser-test.mjs';
const base=process.env.SITE_BROWSER_URL||'http://127.0.0.1:8787';
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
 for(const width of [1440,768,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  for(const route of ['/portal/','/portal/ppdb.html','/portal/panduan.html','/edu/','/portal/edu/']){
   const response=await page.goto(base+route,{waitUntil:'networkidle'});assert.equal(response.status(),200);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,route+' overflow '+width);
   if(route==='/portal/'){
    assert.equal(await page.locator('#auth-form').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<innerHeight*1.9),'Portal terlalu panjang');
    await page.getByRole('link',{name:'Buka PPDB →',exact:true}).click();await page.waitForURL('**/portal/ppdb.html');
    await page.getByRole('link',{name:'Baca panduan PPDB →',exact:true}).click();await page.waitForURL('**/portal/panduan.html');
    await page.goto(base+'/portal/');await page.getByRole('link',{name:'Buka Edu Hub →',exact:true}).click();await page.waitForURL('**/edu/');
    await page.goto(base+'/portal/');
   }
   await page.screenshot({path:'.vercel/screenshots/pages-'+route.replaceAll('/','-').replaceAll('.','-')+'-'+width+'.png',fullPage:true});
  }
  assert.deepEqual(errors,[]);await page.close();console.log('PASS halaman terpisah '+width+': navigasi nyata, panjang portal ringkas, tanpa overflow/error.');
 }
 const context=await browser.newContext();
 await context.route('**/portal/ppdb.html*',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="referrer" content="no-referrer"><title>Callback fixture</title>'}));
 const page=await context.newPage();
 for(const fragment of ['#ppdb','#access_token=synthetic&refresh_token=synthetic&type=recovery','#access_token=synthetic&refresh_token=synthetic&type=invite']){
  await page.goto(base+'/portal/'+fragment,{waitUntil:'networkidle'});assert.equal(new URL(page.url()).pathname,'/portal/ppdb.html');
  if(fragment.includes('access_token'))assert.equal(new URL(page.url()).hash,fragment);
 }
 await page.goto(base+'/portal/#panduan',{waitUntil:'networkidle'});assert.equal(new URL(page.url()).pathname,'/portal/panduan.html');
 await context.close();console.log('PASS callback/bookmark legacy: tujuan internal, recovery/invite dipertahankan (token sintetis, tanpa backend).');
}finally{await browser.close();}
