// Maximum five synthetic turns, sequential, no retries, stop at first unavailable reply.
// Persist metadata only. --inspect prints synthetic content transiently for review.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {management} from './ppdb-audit.mjs';
const project='tlouagpcnbqatvliwhwb';
const fn=(await management('projects/'+project+'/functions')).find(f=>f.slug==='bu-kamad-ai');assert.equal(fn.verify_jwt,true);
const key=(await readFile('supabase-config.js','utf8')).match(/sb_publishable_[A-Za-z0-9_-]+/)[0];
const prompts=[
 'Buat tepat 10 soal bangun ruang kelas 6, kunci dan pembahasan. Gunakan data ini tanpa mengubahnya: 1 balok p8 l5 t3; 2 prisma segitiga sama sisi s6 tinggi10; 3 luas selimut tabung r4 t12 pi3.14; 4 limas persegi s9 t7; 5 kerucut r3 t8 pi3.14; 6 luas bola r5 pi3.14; 7 balok volume540 tinggi9 panjang2kali lebar cari dimensi; 8 luas permukaan prisma persegi s4 t15; 9 limas alas segitiga sama kaki alas10 sisi sama13 tinggi limas6; 10 tabung volume1500 tinggi15 pi3.14 cari radius. Semua dimensi cm.',
 'Jelaskan pembahasan dan koreksi kunci lama kerucut 226,08 dan luas prisma persegi 172. Apakah sesuai kurikulum?',
 'Tulis ulang 10 soal lengkap dengan kunci dan pembahasan dari data awal.',
 'Bisakah materi terakhir diunduh Word?',
 'Kenapa baru 5? Saya minta tulis ulang 10 soal lengkap beserta kunci dan pembahasan.'
];
const history=[],report={project,version:fn.version,verify_jwt:fn.verify_jwt,maxRequests:5,retries:0,synthetic:true,live:true,cases:[],quality:'not-assessed'};
for(const [i,prompt]of prompts.entries()){
 history.push({role:'user',content:prompt});let r,j;
 try{r=await fetch('https://'+project+'.supabase.co/functions/v1/bu-kamad-ai',{method:'POST',headers:{apikey:key,'Content-Type':'application/json',Origin:'https://mim-redisari.vercel.app'},body:JSON.stringify({messages:history}),signal:AbortSignal.timeout(100000)});j=await r.json();}catch{j={};}
 const c={turn:i+1,http:r?.status||null,provider:j.provider||null,model:j.model||null,finish:j.finish||null,complete:j.complete??null,math:j.math||null,failures:j.failures||[],available:!!r?.ok};report.cases.push(c);console.log(JSON.stringify(c));
 if(!r?.ok){report.quality='blocked-by-provider-availability';break;}
 c.numberedItems=(j.reply.match(/^\d+\. /gm)||[]).length;c.keys=(j.reply.match(/Kunci:/g)||[]).length;c.explanations=(j.reply.match(/Pembahasan:/g)||[]).length;
 c.numericCaseChecks=i===0?['120 cm³','155,884573','301,44','189 cm³','75,36','314 cm²','5,477226','10,954451','272 cm²','5,643326'].map(value=>({value,present:j.reply.includes(value)})):null;
 if(process.argv.includes('--inspect'))console.log('SYNTHETIC_REVIEW '+(i+1)+'\n'+j.reply+'\nEND_REVIEW');
 history.push({role:'assistant',content:j.reply});if(i<prompts.length-1)await new Promise(r=>setTimeout(r,8000));
}
await mkdir('.vercel',{recursive:true});await writeFile('.vercel/bu-kamad-completion-live-proof.json',JSON.stringify(report,null,2));console.log('LIVE_SUMMARY',JSON.stringify({version:report.version,requests:report.cases.length,quality:report.quality}));
