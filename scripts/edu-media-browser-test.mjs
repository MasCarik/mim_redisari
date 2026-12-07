// Actual private media + read-only actual DB in memory. AUTH IS SIMULATED via routed backend.
// Never emit private content, assertion values, response bodies or browser diagnostics.
import {readFile,readdir,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {readonlyQuery,checkProject} from './edu-db.mjs';
import {validateMedia,optionResult} from '../edu/media.js';
let step='preflight',browser;
let failedCheck='browser-operation';
const check=(value,label)=>{if(!value){failedCheck=label;throw Error(label);}};
try {
 const inputPath='.vercel/private/edu-media-input.json';
 execFileSync('git',['check-ignore','--quiet',inputPath]);
 const input=JSON.parse(await readFile(inputPath,'utf8'));
 check(input.length===6&&input.every(x=>/^[0-9a-f-]{36}$/.test(x.id)&&validateMedia(x.media).valid),'input-contract');
 step='db-project';await checkProject();
 step='db-rows';const rows=await readonlyQuery(`select id,author_id,version,state,reviewer_id,reviewed_version,editorial_notes,curriculum,payload,media from public.edu_items where id in (${input.map(x=>"'"+x.id+"'").join(',')}) order by payload->>'grade'`);
 check(rows.length===6&&new Set(rows.map(r=>r.payload.grade)).size===6,'six-grades');
 check(rows.every(r=>r.state==='draft'&&r.version===input.find(x=>x.id===r.id).expectedVersion+1&&isDeepStrictEqual(r.media,input.find(x=>x.id===r.id).media)),'actual-db-equality');
 step='db-safety';const safety=await readonlyQuery("select count(*) as published from public.edu_items where state='published'");
 const registration=await readonlyQuery('select registration_enabled from public.admission_service_settings limit 1');
 check(Number(safety[0].published)===0&&registration[0].registration_enabled===false,'closed-production');
 // Check original guide/story/feedback against tracked and deployable files, without emitting matches.
 const secrets=rows.flatMap(r=>[r.media.guide,r.payload.steps,r.payload.assessment,...r.media.cards.map(c=>c.text),...r.media.activities.flatMap(a=>a.options.map(o=>o.feedback))]).filter(s=>s.length>=80);
 step='tracked-scan';const tracked=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
 const untracked=execFileSync('git',['ls-files','--others','--exclude-standard','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
 const publicFiles=[];const walk=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())await walk(p);else publicFiles.push(p);}};await walk('dist');
 for(const f of [...new Set([...tracked,...untracked,...publicFiles])]){const text=await readFile(f,'utf8');check(!secrets.some(s=>text.includes(s)),'private-content-in-tracked-or-dist');}
 // Reject explicit answer markings in student-facing fields; correctness flags stay private.
 const studentText=rows.flatMap(r=>[...r.media.cards.flatMap(c=>[c.label,c.text]),...r.media.worksheet,...r.media.activities.flatMap(a=>[a.prompt,...a.options.map(o=>o.label)])]);
 check(!studentText.some(s=>/\b(?:kunci jawaban|jawaban benar|pilihan benar|correct answer)\s*[:=]|[✓✔]/i.test(s)),'student-answer-marking');
 console.log('PASS actual DB/input equality: six draft grades; published=0; registration=false; private-content/answer-marking scan');
 let modulePath;const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');
 for(const d of await readdir(cache)){const root=path.join(cache,d,'node_modules','playwright');try{if(JSON.parse(await readFile(path.join(root,'package.json'),'utf8')).version==='1.57.0')modulePath=path.join(root,'index.mjs');}catch{}}
 check(modulePath,'playwright-required');const {chromium}=await import(pathToFileURL(modulePath).href);
 browser=await chromium.launch({headless:true,channel:'chrome'});await mkdir('.vercel/screenshots',{recursive:true});
 const backend='https://abcdefghijklmnopqrst.supabase.co',base='http://127.0.0.1:8787';
 for(const width of [390,768,1440]){
  step='browser-'+width;
  const context=await browser.newContext({viewport:{width,height:900},hasTouch:true}),page=await context.newPage();
  const errors=[],requests=[];let responseRows=rows,denied=false;
  page.on('pageerror',()=>errors.push('pageerror'));page.on('console',m=>{if(m.type()==='error')errors.push('console-error');});
  await context.route('**/portal/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.MIM_PORTAL_CONFIG='+JSON.stringify({supabaseUrl:backend,publishableKey:'sb_publishable_test'})}));
  await context.route(backend+'/**',r=>{
   const p=new URL(r.request().url()).pathname;requests.push(r.request().postData()||'');
   const json=(x,status=200)=>r.fulfill({status,contentType:'application/json',body:JSON.stringify(x)});
   if(p.endsWith('/token'))return json({access_token:'SIMULATED-access',refresh_token:'SIMULATED-refresh',expires_in:3600});
   if(p.endsWith('/edu_workspace'))return denied?json({message:'SIMULATED account access closed'},403):json({user_id:rows[0].author_id,roles:['edu_author'],items:responseRows});
   if(p.endsWith('/logout'))return r.fulfill({status:204});
   errors.push('unexpected-backend');return r.abort();
  });
  const activate=async locator=>{await locator.focus();await page.keyboard.press('Enter');};
  const button=name=>page.getByRole('button',{name,exact:true});
  const login=async()=>{await page.fill('[name=email]','media-test@example.invalid');await page.fill('[name=password]','SIMULATED-only');await button('Masuk Edu').click();await page.locator('#workspace:visible').waitFor();};
  const open=async grade=>{await page.locator('[data-grade="'+grade+'"]').click();await button('Pratinjau / cetak paket privat').click();};
  const geometry=async()=>check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'screen-overflow');
  await page.goto(base+'/portal/edu/');await login();
  for(const row of rows){
   step='grade-'+row.payload.grade+'-'+width;await open(row.payload.grade);
   await activate(page.locator('.preview-navigation [data-view=media]'));
   const media=page.locator('.preview-panel[data-view=media]'),stage=media.locator('.activity-stage');
   check(await media.locator('.map-marker').count()===row.media.cards.length,'map-count');
   check(await media.locator('.map-coordinates li').count()===row.media.cards.length,'coordinate-count');
   const map=await media.locator('.map-plane').evaluate(el=>({label:el.getAttribute('aria-label'),marks:[...el.children].map(n=>({left:n.style.left,top:n.style.top,box:n.getBoundingClientRect().toJSON()})),box:el.getBoundingClientRect().toJSON()}));
   row.media.cards.forEach((c,i)=>{check(map.marks[i].left===c.x+'%'&&map.marks[i].top===(100-c.y)+'%','map-position');check(map.label.includes(c.label),'map-accessible-label');});
   await media.locator('.card-deck summary').tap();
   await button('Kartu berikutnya').tap();check(await media.locator('.card-deck .media-card').getAttribute('data-card-id')===row.media.cards[1].id,'deck-next');
   await activate(button('Kartu sebelumnya'));check(await media.locator('.card-deck .media-card').getAttribute('data-card-id')===row.media.cards[0].id,'deck-prev');
   for(const [i,a] of row.media.activities.entries()){
    check(await stage.locator('h2').textContent()===a.prompt,'activity-prompt');
    check(await stage.locator('.media-card').count()===a.card_ids.length,'activity-card-count');
    const options=stage.locator('.activity-options button');check(await options.count()===a.options.length,'option-count');
    const bad=a.options.findIndex(o=>!o.correct),good=a.options.findIndex(o=>o.correct);
    for(const index of [...new Set([bad,good,0].filter(v=>v>=0))]){
     if(index===0)await options.nth(index).tap();else await activate(options.nth(index));
     check(await stage.locator('.activity-feedback').textContent()===optionResult(a,index),'meaningful-feedback');
    }
    if(a.kind==='count'){
     await button('Kurangi satu').tap();check(await stage.locator('output').textContent()==='0','counter-lower-bound');
     await activate(button('Periksa hitungan'));check((await stage.locator('.activity-feedback').textContent()).includes(a.target===0?'Hitungan sesuai':'Belum sesuai'),'count-retry');
     for(let n=0;n<a.target;n++)await button('Tambah satu').tap();
     await activate(button('Periksa hitungan'));check((await stage.locator('.activity-feedback').textContent()).startsWith('Hitungan sesuai'),'count-target');
     check(await stage.locator('.count-seeds svg').count()===a.target,'count-illustrations');
    }
    await activate(button('Lihat petunjuk / pembahasan'));
    const expected=a.kind==='deliberate'?'Semua pilihan dapat dibahas. Dengarkan alasan teman; tidak ada penilaian moral.':a.kind==='count'?`Target hitungan: ${a.target}. Coba susun dan hitung kembali.`:a.options.filter(o=>o.correct).map(o=>o.label+' — '+o.feedback).join('\n')||'Diskusikan alasanmu bersama guru.';
    check(await stage.locator('.activity-feedback').textContent()===expected,'reveal');await geometry();
    if(i<row.media.activities.length-1){await activate(button('Berikutnya'));check(await stage.locator('h2').evaluate(el=>document.activeElement===el),'navigation-focus-prompt');}
   }
   check((await media.locator('.activity-progress').textContent()).includes(row.media.activities.length+' sudah dijelajahi'),'progress');
   await activate(button('Sebelumnya'));await button('Berikutnya').tap();
   await button('Reset aktivitas').tap();check((await media.locator('.activity-progress').textContent()).includes('0 sudah dijelajahi'),'reset-progress');check(await stage.locator('.activity-feedback').textContent()==='','reset-feedback');
   await button('Presentasi lebar penuh').tap();check(await button('Presentasi lebar penuh').getAttribute('aria-pressed')==='true','presentation');await geometry();await activate(button('Presentasi lebar penuh'));
   for(const name of ['Guru uji pertama','<img src=x onerror=alert(1)> Guru kedua']){await page.fill('[name=copy_teacher]',name);await activate(button('Terapkan / ganti identitas'));check((await page.locator('.copy-identity').textContent()).includes(name),'identity-twice');}
   check(await page.locator('#private-preview img').count()===0,'identity-literal');
   await button('Reset identitas').tap();check(await page.inputValue('[name=copy_teacher]')==='','identity-reset');
   // One representative per phase, all three print modes, at every viewport.
   if(['1','3','5'].includes(row.payload.grade))for(const mode of ['teacher','media','worksheet']){
    step='print-'+row.payload.grade+'-'+mode+'-'+width;
    await page.selectOption('[name=print_mode]',mode);await page.emulateMedia({media:'print'});
    await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
    const selector=mode==='teacher'?'.teacher-panel':'.print-'+mode;
    check(await page.locator(selector).isVisible(),'print-mode-visible');check(await page.locator('.identity-form').isHidden(),'print-hide-form');
    if(mode!=='teacher'){
     check(await page.locator('.teacher-panel').isHidden(),'student-hide-teacher');
     const text=await page.locator(selector).textContent();
     check(!text.includes(row.media.guide),'student-no-guide');
     for(const a of row.media.activities)for(const o of a.options)if(o.feedback.length>30&&!row.media.cards.some(c=>c.text.includes(o.feedback))&&!a.options.some(v=>v.label.includes(o.feedback)))check(!text.includes(o.feedback),'student-no-feedback');
     check(!text.includes('Target hitungan:')&&!text.includes(row.payload.assessment),'student-no-key');
    }else check(await page.locator('.teacher-panel details').getAttribute('open')!==null,'teacher-print-expanded');
    // A4 content geometry (182 x 269 mm): browser print DOM, not extracted PDF text.
    await page.setViewportSize({width:688,height:1017});
    const geometry=await page.locator(selector).evaluate(root=>[...root.querySelectorAll('.media-card,.worksheet-item,.position-map')].filter(e=>e.getBoundingClientRect().height>0).map(e=>({height:e.getBoundingClientRect().height,avoid:getComputedStyle(e).breakInside,width:e.getBoundingClientRect().width})));
    check(geometry.every(r=>r.height<=1017&&r.width<=688&&r.avoid==='avoid'),'print-unbreakable-geometry');
    await page.pdf({path:`.vercel/screenshots/media-private-${row.payload.grade}-${mode}-${width}.pdf`,preferCSSPageSize:true,printBackground:true});
    await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));await page.emulateMedia({media:'screen'});await page.setViewportSize({width,height:900});
   }
   await page.screenshot({path:`.vercel/screenshots/media-private-${row.payload.grade}-${width}.png`,fullPage:true});
   await page.fill('[name=copy_teacher]','Ephemeral close marker');await button('Tutup pratinjau').tap();await open(row.payload.grade);check(await page.inputValue('[name=copy_teacher]')==='','preview-close-erases');await button('Tutup pratinjau').click();
   console.log(`PASS ACTUAL media grade=${row.payload.grade} width=${width}: keyboard+touch activities/cards/map/retry/reveal/reset/progress/presentation/identity; AUTH SIMULATED`);
  }
  step='fallback-'+width;
  for(const mediaValue of [null,{schema_version:999}]){
   responseRows=[{...rows[0],media:mediaValue}];await page.locator('#refresh').click();await page.locator('[data-grade="1"]').click();await page.locator('#items article').waitFor();await open(rows[0].payload.grade);
   check(await page.locator('.preview-navigation button').count()===1,'fallback-teacher-only');check(await page.locator('[name=print_mode] option').count()===1,'fallback-print-teacher-only');check((await page.locator('.teacher-panel').textContent()).includes(mediaValue===null?'belum tersedia':'tidak valid'),'fallback-message');await button('Tutup pratinjau').click();
  }
  responseRows=rows;await page.locator('#refresh').click();await page.locator('[data-grade="1"]').click();await page.locator('#items article').waitFor();await open(rows[0].payload.grade);
  await context.setOffline(true);await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('offline'));await activate(page.locator('.preview-navigation [data-view=media]'));await button('Berikutnya').tap();await button('Reset aktivitas').tap();await geometry();await context.setOffline(false);
  await page.fill('[name=copy_teacher]','Logout ephemeral marker');await button('Keluar').click();await page.locator('#auth:visible').waitFor();check(await page.locator('#private-preview').textContent()==='','logout-erases');await login();await open(rows[0].payload.grade);check(await page.inputValue('[name=copy_teacher]')==='','logout-relogin');await button('Tutup pratinjau').click();
  denied=true;await page.locator('#refresh').click();await page.locator('#auth:visible').waitFor();check(await page.locator('#private-preview').textContent()===''&&await page.locator('#items article').count()===0,'account-close-erases');
  // The deliberate 403 emits one expected browser network console error.
  check(errors.filter(e=>e==='pageerror'||e==='unexpected-backend').length===0,'browser-errors');check(errors.filter(e=>e==='console-error').length===1,'unexpected-console-errors');
  check(await page.evaluate(()=>localStorage.length+sessionStorage.length)===0,'storage-empty');
  check(requests.every(b=>!b.includes('Guru')&&!b.includes('Ephemeral')&&!b.includes('ephemeral')),'identity-not-transmitted');
  await context.close();console.log(`PASS width=${width}: missing/invalid media, actual browser offline/local interaction, logout/relogin, SIMULATED account-closed 403, no unexpected browser errors/storage/overflow`);
 }
 console.log('PASS print: grades 1/3/5 x teacher/media/LKPD x three widths; 27 ignored PDFs, DOM geometry inspected; PDF text/visual inspection NOT performed.');
}catch{console.error('FAIL media browser at controlled step: '+step+' / '+failedCheck+'; private diagnostics withheld.');process.exitCode=1;}finally{await browser?.close();}
