import {chromium} from './ppdb-browser-test.mjs';
const browser=await chromium.launch({headless:true,channel:'chrome'});
const base=process.env.SITE_BROWSER_URL||'http://127.0.0.1:8787';
const pages=['index.html','profil.html','fasilitas.html','kegiatan.html','galeri.html','inspirasi.html'];
try{
 for(const width of [1440,1024,768,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  for(const file of pages){
   const errors=[];const handler=e=>errors.push(e.message);page.on('pageerror',handler);
   await page.goto(base+'/'+file,{waitUntil:'networkidle'});
   const nav=page.locator('#mainNav');
   if(width<=980){
    await page.locator('#menuBtn').click();
    if(await page.locator('#menuBtn').getAttribute('aria-expanded')!=='true')throw Error('Toggle gagal '+file);
   }
   if(!(await nav.isVisible())||await nav.locator('a').count()!==7)throw Error('Menu tidak lengkap '+file);
   for(const a of await nav.locator('a').all())if(!(await a.isVisible()))throw Error('Link tersembunyi '+file);
   const state=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,navRight:document.querySelector('#mainNav').getBoundingClientRect().right}));
   if(state.overflow||state.navRight>width+1||errors.length)throw Error('Layout/error '+width+' '+file+' '+JSON.stringify({state,errors}));
   if(await nav.locator('a[aria-current=page]').getAttribute('href')!==file)throw Error('Active page gagal');
   if(width<=980){await nav.locator('a').first().focus();await page.keyboard.press('Escape');if(await nav.isVisible())throw Error('Escape gagal');await page.locator('#menuBtn').click();}
   if(file==='index.html'||file==='inspirasi.html')await page.screenshot({path:`.vercel/screenshots/nav-${file}-${width}.png`,fullPage:false});
   await nav.locator('a[href="portal/"]').click();await page.waitForURL('**/portal/');
   if(!(await page.locator('.service-chooser').isVisible()))throw Error('Portal Layanan salah tujuan');
   page.off('pageerror',handler);
   console.log('PASS navigasi '+width+' '+file+': tujuh menu, aktif, keyboard/mobile, tujuan portal, tanpa overflow/error.');
  }
  await page.close();
 }
}finally{await browser.close();}
