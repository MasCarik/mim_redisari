// Real Chromium downloads and races; synthetic AI responses, zero provider calls.
import assert from 'node:assert/strict';
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';import {pathToFileURL} from 'node:url';
import {renderWorksheet} from '../supabase/functions/bu-kamad-ai/math.js';
let modulePath;const cache=path.join(process.env.LOCALAPPDATA,'npm-cache','_npx');for(const d of await readdir(cache)){const p=path.join(cache,d,'node_modules/playwright');try{if(JSON.parse(await readFile(path.join(p,'package.json'),'utf8')).version==='1.57.0')modulePath=path.join(p,'index.mjs');}catch{}}
const {chromium}=await import(pathToFileURL(modulePath).href),browser=await chromium.launch({headless:true,channel:'chrome'});
const specs=Array.from({length:10},(_,i)=>({op:'cuboidVolume',values:{p:i+2,l:3,h:4}})),worksheet=renderWorksheet(JSON.stringify({items:specs}),10);
const report=[];await mkdir('.vercel',{recursive:true});
try{for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:900},acceptDownloads:true});let behavior='normal',release;const requests=[],downloads=[];
 page.on('download',d=>downloads.push(d));
 await page.route('**/portal/config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.MIM_PORTAL_CONFIG={environment:"production-closed",supabaseUrl:"",publishableKey:""};'}));
 await page.route('**/functions/v1/bu-kamad-ai',async r=>{requests.push(r.request().postDataJSON());const current=behavior;if(current==='delay')await new Promise(resolve=>release=resolve);if(current==='error')return r.fulfill({status:503,json:{category:'unavailable',retryable:true}});await r.fulfill({json:{...worksheet,reply:current==='partial'?'1. Bagian pertama\n[Belum lengkap]':worksheet.reply,complete:current!=='partial',continuable:current==='partial',provider:'Synthetic',mode:'generative'}}).catch(()=>{});});
 await page.goto('http://127.0.0.1:8787/index.html',{waitUntil:'networkidle'});await page.locator('#bkLauncher').click();
 const input=page.locator('#bkInput'),messages=page.locator('#bkMessages');
 const query=async q=>{await input.fill(q);await input.press('Enter');await page.waitForFunction(()=>!document.querySelector('.bk-form button').disabled);};
 await query('Buat 10 soal kelas 6 bangun ruang lengkap dengan kunci dan pembahasan');assert.equal((await messages.textContent()).match(/Kunci:/g).length,10);
 await query('Jelaskan pembahasan soal sebelumnya');assert.equal(requests.at(-1).messages.length,3);
 await query('Tulis ulang 10 soal lengkap');assert.equal(requests.at(-1).messages.length,5);
 const downloadPromise=page.waitForEvent('download');await messages.getByRole('button',{name:'Unduh Word'}).click();const d=await downloadPromise;assert.equal(d.suggestedFilename(),'Bu-Kamad-materi-draf.docx');await d.saveAs('.vercel/bu-kamad-browser-'+width+'.docx');const bytes=await readFile('.vercel/bu-kamad-browser-'+width+'.docx');assert.equal(bytes.readUInt32LE(0),0x04034b50);assert.equal(bytes.toString().match(/Kunci:/g).length,10);assert.ok(!bytes.toString().includes('Jelaskan pembahasan soal sebelumnya'));
 const count=requests.length;const wordPromise=page.waitForEvent('download');await query('tolong unduh word');await wordPromise;assert.equal(requests.length,count);
 behavior='error';await query('Kenapa baru 5 soal? Tulis ulang 10 lengkap.');assert.doesNotMatch((await messages.locator('.bk-bot').last().textContent()),/PPDB|visi|lupa sandi/);const failed=requests.at(-1);behavior='normal';await messages.getByRole('button',{name:'Coba ulang'}).click();await page.waitForFunction(()=>!document.querySelector('.bk-form button').disabled);assert.deepEqual(requests.at(-1),failed);
 behavior='partial';await query('Buat 10 soal lengkap');assert.ok(await messages.getByRole('button',{name:'Lanjutkan'}).isVisible());await messages.getByRole('button',{name:'Lanjutkan'}).click();await page.waitForFunction(()=>!document.querySelector('.bk-form button').disabled);await messages.getByRole('button',{name:'Lanjutkan'}).click();await page.waitForFunction(()=>!document.querySelector('.bk-form button').disabled);assert.equal(await messages.getByRole('button',{name:'Lanjutkan'}).count(),0);
 await page.locator('.bk-reset').click();assert.equal(await messages.getByRole('button',{name:'Unduh Word'}).count(),0);behavior='delay';await input.fill('Buat materi balok');await input.press('Enter');await page.waitForTimeout(150);await page.locator('.bk-reset').click();release?.();await page.waitForTimeout(150);assert.equal(await messages.textContent(),'');assert.equal(downloads.length,2);
 behavior='normal';await query('Jelaskan pecahan');assert.equal(requests.at(-1).messages.length,1);
 report.push({width,synthetic:true,tenItems:true,followup:true,rewrite:true,docxDownload:true,explicitWordRequest:true,retryExactPending:true,noPPDBLearningFallback:true,continuationsBounded:2,resetStale:true});await page.close();
}await writeFile('.vercel/bu-kamad-completion-browser-proof.json',JSON.stringify(report,null,2));console.log('PASS synthetic acceptance, local actual Word downloads, pending recovery, bounded continuation and reset at 390/1440');}finally{await browser.close();}
