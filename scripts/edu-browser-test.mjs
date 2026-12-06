// Frontend-only synthetic browser checks. Import also runs the existing PPDB smoke test.
import {chromium} from './ppdb-browser-test.mjs';
import assert from 'node:assert/strict';
import {defaultCurriculum} from '../edu/curriculum.js';
const curriculum={...defaultCurriculum(),phase:'A',subject:'Literasi',context:'intrakurikuler',cp_status:'not-mapped',cp_reason:'Synthetic practice only',rights_status:'verified',source_status:'verified'};
import {mkdir} from 'node:fs/promises';
const base = process.env.EDU_BROWSER_URL || 'http://127.0.0.1:8787';
const id = '11111111-1111-4111-8111-111111111111';
const authorID = '22222222-2222-4222-8222-222222222222';
const reviewerID = '33333333-3333-4333-8333-333333333333';
const payload = {title:'Materi sintetis browser',objectives:'Tujuan sintetis',grade:'1',theme:'akhlak',kind:'sumber-ajar',tools:'Alat sintetis',steps:'Langkah sintetis',assessment:'Asesmen sintetis',adaptation:'Adaptasi sintetis',sources:'<img src=x onerror=alert(1)> sumber sintetis',author:'Penulis sintetis, bukan identitas nyata',license:'CC0-1.0'};
const config = {supabaseUrl:'https://abcdefghijklmnopqrst.supabase.co',publishableKey:'sb_publishable_test'};
const browser = await chromium.launch({headless:true,channel:'chrome'});
await mkdir('.vercel/screenshots',{recursive:true});
try {
  for (const width of [1440,768,390]) {
    const context = await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
    const page = await context.newPage(); const errors = []; page.on('pageerror',error=>errors.push(error.message));
    let mode='empty',state='draft',version=1,currentPayload={...payload},userID=authorID,roles=['edu_author'];
    let calls=[];
    await context.route('**/portal/config.js',route=>route.fulfill({contentType:'application/javascript',body:'window.MIM_PORTAL_CONFIG='+JSON.stringify(config)}));
    await context.route('https://abcdefghijklmnopqrst.supabase.co/**',async route=>{
      const request=route.request(); const path=new URL(request.url()).pathname;
      calls.push({path,body:request.postDataJSON(),headers:request.headers()});
      const json=value=>route.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(value)});
      if(path.endsWith('/edu_catalog')) {
        if(mode==='error') return route.fulfill({status:503,body:'Unavailable'});
        if(mode==='offline') return route.abort('internetdisconnected');
        return json(mode==='empty'?[]:[{id,version,payload:currentPayload,curriculum,published_at:'2026-12-01T00:00:00Z'}]);
      }
      if(path.endsWith('/token')) return json({access_token:'synthetic-access',refresh_token:'synthetic-refresh',expires_in:3600});
      if(path.endsWith('/user')) return json({id:userID});
      if(path.endsWith('/logout')) return route.fulfill({status:204});
      if(path.endsWith('/edu_workspace')) return json({user_id:userID,roles,items:[{id,version,state,payload:currentPayload,curriculum,author_id:authorID,reviewer_id:['approved','published'].includes(state)?reviewerID:null,reviewed_version:['approved','published'].includes(state)?version:null}]});
      if(path.endsWith('/edu_save_curriculum')) {
        const body=request.postDataJSON(); assert.equal(body.p_version,version); assert.equal(body.p_id,id);
        assert.equal(body.p_curriculum.phase,'A'); assert.equal(body.p_editorial_notes,'Bukti privat sintetis');
        currentPayload=body.p_payload; version++; return json(id);
      }
      if(path.endsWith('/edu_transition')) {
        const body=request.postDataJSON(); assert.equal(body.p_version,version);
        state={submit:'submitted',approve:'approved',publish:'published',withdraw:'withdrawn'}[body.p_action]; return json(null);
      }
      throw Error('Unexpected route '+path);
    });
    await page.goto(base+'/edu/');
    await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Belum ada materi terbit'));
    mode='error'; await page.getByRole('button',{name:'Muat ulang',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('belum tersedia'));
    mode='offline'; await page.getByRole('button',{name:'Muat ulang',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('offline'));
    mode='published'; await page.getByRole('button',{name:'Muat ulang',exact:true}).click();
    await page.getByRole('link',{name:payload.title,exact:true}).waitFor();
    await page.selectOption('#grade','6'); assert.equal(await page.locator('#items article').count(),0);
    await page.selectOption('#grade','1'); await page.fill('#search','sintetis');
    await page.selectOption('#phase','B'); assert.equal(await page.locator('#items article').count(),0);
    await page.selectOption('#phase','A'); await page.selectOption('#subject','Literasi');
    await page.selectOption('#theme','akhlak'); await page.selectOption('#kind','sumber-ajar');
    await page.getByRole('link',{name:payload.title,exact:true}).click();
    await page.locator('#material:visible').waitFor();
    assert.ok((await page.locator('#meta').textContent()).includes('Versi 1 telah direview'));
    assert.ok((await page.locator('#meta').textContent()).includes('audit privat'));
    assert.equal(await page.locator('#content img').count(),0);
    assert.ok((await page.locator('#content').textContent()).includes('<img src=x'));
    await page.evaluate(()=>{window.print=()=>{window.__printed=true;};});
    await page.getByRole('button',{name:'Cetak materi'}).click(); assert.equal(await page.evaluate(()=>window.__printed),true);
    await page.evaluate(()=>{Object.defineProperty(navigator,'share',{value:undefined,configurable:true});Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true});});
    await page.getByRole('button',{name:'Bagikan tautan'}).click(); assert.equal(await page.locator('#share-link').textContent(),base+'/edu/detail.html?id='+id);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.screenshot({path:'.vercel/screenshots/edu-detail-'+width+'.png',fullPage:true});
    await page.goto(base+'/edu/detail.html?id=invalid'); await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('ID materi tidak valid'));
    await page.goto(base+'/portal/edu/#type=recovery&access_token=synthetic-secret');
    await page.waitForFunction(()=>!location.hash); assert.ok((await page.locator('#message').textContent()).includes('portal autentikasi asal'));
    await page.fill('[name=email]','test@example.invalid'); await page.fill('[name=password]','synthetic-password'); await page.getByRole('button',{name:'Masuk Edu',exact:true}).click();
    await page.locator('#workspace:visible').waitFor();
    await page.getByRole('button',{name:'Edit draft',exact:true}).click();
    await page.getByText('2 · Kurikulum, KBC dan pemeriksaan editorial',{exact:true}).click();
    await page.selectOption('[name=curriculum_phase]','C');
    await page.getByRole('button',{name:'Simpan draft',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Fase harus sesuai kelas'));
    assert.equal(version,1);
    await page.selectOption('[name=curriculum_phase]','A');
    await page.fill('[name=editorial_notes]','Bukti privat sintetis');
    await page.fill('[name=title]','Judul baru sintetis'); await page.getByRole('button',{name:'Simpan draft',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Draft tersimpan'));
    assert.equal(version,2);
    page.on('dialog',dialog=>dialog.type()==='prompt'?dialog.accept('Catatan sintetis pengujian'):dialog.accept());
    await page.getByRole('button',{name:'Ajukan review',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Perubahan status dikonfirmasi'));
    assert.equal(state,'submitted'); assert.equal(version,2);
    userID=reviewerID; roles=['edu_reviewer'];
    await page.getByRole('button',{name:'Muat ulang',exact:true}).click(); await page.getByRole('button',{name:'Setujui hasil review'}).click();
    await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Perubahan status dikonfirmasi'));
    assert.equal(state,'approved'); assert.equal(version,2);
    roles=['edu_publisher']; await page.getByRole('button',{name:'Muat ulang',exact:true}).click();
    await page.getByRole('button',{name:'Terbitkan',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Perubahan status dikonfirmasi'));
    assert.equal(state,'published'); assert.equal(version,2);
    await page.getByRole('button',{name:'Tarik materi'}).click();
    await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Perubahan status dikonfirmasi'));
    assert.equal(state,'withdrawn'); assert.equal(version,2);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
    assert.ok(calls.filter(call=>call.path.endsWith('/edu_catalog')).every(call=>!call.headers.authorization));
    assert.ok(calls.filter(call=>call.path.endsWith('/edu_workspace')).every(call=>call.headers.authorization==='Bearer synthetic-access'));
    await page.screenshot({path:'.vercel/screenshots/edu-workspace-'+width+'.png',fullPage:true});
    await page.getByRole('button',{name:'Keluar',exact:true}).click(); await page.locator('#auth:visible').waitFor();
    assert.equal(await page.locator('#items').textContent(),'');
    assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
    assert.deepEqual(errors,[]);
    console.log('PASS Edu browser '+width+': katalog/filter/detail literal/share/print, callback strip, Auth REST dan save/transisi/logout; tanpa overflow/storage/error.');
    await context.close();
  }
} finally { await browser.close(); }
