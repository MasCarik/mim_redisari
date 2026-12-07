// Real Chromium geometry/style and normalized screenshot equality, plus native active captures.
import {chromium} from './ppdb-browser-test.mjs';
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {pages} from './sync-navigation.mjs';
const browser=await chromium.launch({headless:true,channel:'chrome'});
const base=process.env.SITE_BROWSER_URL||'http://127.0.0.1:8787';
await mkdir('.vercel/screenshots',{recursive:true});
const report=[];
const selectors=['.site-topline','.site-topline .container','.site-header','.site-nav-wrap','.brand','.brand img','.brand strong','.brand small','#mainNav','#menuBtn','.site-contact'];
async function metrics(page){return page.evaluate(selectors=>Object.fromEntries(selectors.map(s=>{const e=document.querySelector(s),c=getComputedStyle(e),r=e.getBoundingClientRect();return [s,{rect:{x:r.x,y:r.y,width:r.width,height:r.height},style:Object.fromEntries(['display','position','color','backgroundColor','borderBottom','boxShadow','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','padding','gap'].map(k=>[k,c[k]]))}]})),selectors);}
async function headerPixels(page){
 const r=await page.locator('.site-header').boundingBox();
 // Exclude fractional outer raster row: it belongs to the page hero, not the header.
 // Chromium may reuse a different image mipmap when Galeri also draws the logo large.
 // The logo source/geometry/transparency are independently checked; mask only its raster.
 return page.screenshot({clip:{x:r.x,y:Math.ceil(r.y),width:r.width,height:Math.floor(r.height)-1},mask:[page.locator('.site-header .brand img')],maskColor:'#071a18'});
}
async function equalPixels(page,a,b,label){
 const diff=await page.evaluate(async images=>{
  const data=[];for(const src of images){const i=new Image();i.src='data:image/png;base64,'+src;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);data.push(x.getImageData(0,0,c.width,c.height));}
  if(data[0].width!==data[1].width||data[0].height!==data[1].height)return {size:true};
  let n=0,minX=9999,minY=9999,maxX=0,maxY=0;for(let k=0;k<data[0].data.length;k+=4)if(data[0].data.slice(k,k+4).some((v,j)=>v!==data[1].data[k+j])){n++;const x=k/4%data[0].width,y=Math.floor(k/4/data[0].width);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}return {n,minX,maxX,minY,maxY};
 },[a.toString('base64'),b.toString('base64')]);
 assert.equal(diff.n,0,label+' '+JSON.stringify(diff));
}
try{
 for(const width of [1440,1024,980,768,390,320]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  let reference,openReference,scrollReference,referencePixels,openPixels;
  for(const [file] of pages){
   const errors=[];const handler=e=>errors.push(e.message);page.on('pageerror',handler);
   await page.goto(base+'/'+file,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);await page.mouse.move(0,899);
   const nav=page.locator('#mainNav'),button=page.locator('#menuBtn');
   assert.equal(await nav.locator('a').count(),7);
   assert.equal(await page.locator('.site-header .brand img').evaluate(e=>new URL(e.src).pathname),'/assets/logo-mim-redisari.png');
   const active=nav.locator('[aria-current=page]');
   assert.equal(await active.count(),1);assert.equal(await active.textContent(),pages.find(([p])=>p===file)[1]);
   const closed=await metrics(page);
   if(!reference){reference=closed;}else assert.deepEqual(closed,reference,'Header closed differs '+width+' '+file);
   if(file==='index.html'&&[1440,768,390,320].includes(width)){
    const before=JSON.parse(await readFile('.vercel/header-baseline.json','utf8').catch(()=> 'null'))?.[width];
    if(before)for(const s of ['.site-header','.site-nav-wrap','.brand','.brand img','.brand strong','.brand small','.site-contact'])assert.deepEqual(closed[s],before[s],'Home baseline drift '+width+' '+s);
   }
   await page.screenshot({path:`.vercel/screenshots/header-${file.replaceAll('/','-')}-${width}.png`});
   // Remove only page-active decoration for cross-page pixel comparisons. Actual active screenshot above remains intact.
   const normalization=await page.addStyleTag({content:'body{background:#071a18!important}.site-header{background:#071a18!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}.site-header #mainNav a.active{color:#b9d0c6!important;box-shadow:none!important}.site-header #mainNav a.active::after{transform:scaleX(0)}.site-header #mainNav .service-link.active{color:#fff!important}'});
   const pixels=await headerPixels(page);
   if(!referencePixels)referencePixels=pixels;else await equalPixels(page,pixels,referencePixels,'Header pixels differ '+width+' '+file);
   if(width<=980){
    await button.focus();await page.keyboard.press('Enter');assert.equal(await button.getAttribute('aria-expanded'),'true');
    assert.ok(await nav.isVisible());
    const open=await metrics(page);if(!openReference)openReference=open;else assert.deepEqual(open,openReference,'Open differs '+file);
    for(const a of await nav.locator('a').all())assert.ok(await a.isVisible());
    await page.mouse.move(0,899);await button.evaluate(e=>e.blur());
    const image=await headerPixels(page);if(!openPixels)openPixels=image;else await equalPixels(page,image,openPixels,'Open pixels differ '+width+' '+file);
    await normalization.evaluate(e=>e.sheet.disabled=true);
    await page.screenshot({path:`.vercel/screenshots/header-open-${file.replaceAll('/','-')}-${width}.png`});
    await normalization.evaluate(e=>e.sheet.disabled=false);
    await nav.locator('a').first().focus();await page.keyboard.press('Escape');assert.ok(await nav.isHidden());assert.equal(await button.getAttribute('aria-expanded'),'false');assert.ok(await button.evaluate(e=>e===document.activeElement));
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow '+file);
   await page.evaluate(()=>scrollTo(0,400));await page.waitForTimeout(50);
   const scrolled=await metrics(page);assert.equal(scrolled['.site-header'].rect.y,0);
   delete scrolled['.site-topline'];delete scrolled['.site-topline .container'];
   if(!scrollReference)scrollReference=scrolled;else assert.deepEqual(scrolled,scrollReference,'Sticky differs '+file);
   await normalization.evaluate(e=>e.sheet.disabled=true);
   await page.screenshot({path:`.vercel/screenshots/header-scroll-${file.replaceAll('/','-')}-${width}.png`});
   for(const link of await page.locator('.site-header a').all()){
    const href=await link.getAttribute('href');const r=await page.request.get(new URL(href,page.url()).href);assert.equal(r.status(),200,'Broken header link '+href);
   }
   assert.equal(errors.length,0,errors.join('\n'));page.off('pageerror',handler);
   report.push({width,file,closed,scrolled,pixelsEqual:true});
   console.log('PASS header '+width+' '+file+': metrics/pixels, active, links, sticky, keyboard, no overflow');
  }
  await page.close();
 }
 // Audit specialized nested public shells: preserve functional local links and brand return targets.
 const page=await browser.newPage();
 for(const file of ['portal/ppdb.html','portal/panduan.html','portal/privasi.html','edu/index.html','edu/sumber.html','edu/referensi.html','edu/detail.html','portal/edu/index.html']){
  await page.goto(base+'/'+file,{waitUntil:'networkidle'});
  for(const a of await page.locator('header a,aside a').all()){
   const href=await a.getAttribute('href');if(!href||href.startsWith('#')||/^https?:/.test(href))continue;
   assert.equal((await page.request.get(new URL(href,page.url()).href)).status(),200,file+' '+href);
  }
  console.log('PASS nested links '+file);
 }
 await page.goto(base+'/index.html#kontak');await page.waitForTimeout(100);
 assert.ok(await page.locator('#kontak').evaluate(e=>e.getBoundingClientRect().top>=document.querySelector('.site-header').getBoundingClientRect().bottom),'Anchor hidden');
 await page.close();
 await writeFile('.vercel/header-visual-report.json',JSON.stringify(report,null,2));
}finally{await browser.close();}
