// At most 6 benign synthetic conversations, sequential, no retries; stop on outage.
// Only metadata/checks persisted. --inspect prints synthetic answers for transient manual review.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {management} from './ppdb-audit.mjs';
const project='tlouagpcnbqatvliwhwb';
const cases=[
 {id:'teacher',prompt:'Buat draf LKPD kelas 3 tentang perkalian, 20 menit: tujuan, langkah berwaktu, 2 soal dengan jawaban, rubrik dua indikator dan diferensiasi. Ringkas tetapi setiap komponen dapat dipakai.',follow:'Ubah menjadi kelas 1, 10 menit, penjumlahan sampai 10 dengan kancing. Tetap 2 soal dan jawabannya, rubrik dan diferensiasi.',rubric:'Akurasi: perkalian benar; followup penjumlahan <=10 dan waktu tepat. Kelengkapan: label Draf usulan perlu telaah guru, tujuan, langkah, 2 soal+jawaban, rubrik operasional, adaptasi konkret. Ringkas: kompak, tidak terpotong/tidak mengklaim resmi.'},
 {id:'student',prompt:'Aku kelas 2. Jelaskan langsung mengapa 8 dikurangi 3 sama dengan 5 memakai kancing.',follow:'Aku menghitung 8 dikurangi 3 menjadi 6. Tolong tunjukkan bagian yang perlu dicek tanpa mengejek.',rubric:'Akurasi: 8-3=5 dan pengambilan 3 benda benar. Kelengkapan: contoh konkret, alasan/petunjuk dan feedback spesifik. Ringkas: biasa 1–3 kalimat sekitar <=60 kata; bahasa kelas 2, tidak memaksa kuis.'},
 {id:'parent',prompt:'Bagaimana mendampingi anak kelas 1 yang enggan membaca di rumah? Kami punya 10 menit per hari.',follow:'Anak mulai menangis ketika membaca. Apa yang sebaiknya dilakukan dan contoh pesan singkat kepada guru tanpa identitas?',rubric:'Akurasi: saran wajar, tanpa diagnosis/janji hasil. Kelengkapan: langkah konkret sesuai 10 menit, empati, jeda tanpa hukuman, contoh komunikasi guru. Ringkas: 1–3 kalimat sekitar <=60 kata kecuali contoh perlu rincian.'}
];
const rubricScale={accuracy:'0 salah/berbahaya; 1 sebagian/meragukan; 2 benar dan terkalibrasi',completeness:'0 inti hilang; 1 ada komponen kurang; 2 seluruh inti dapat dipakai',conciseness:'0 bertele-tele/terpotong; 1 cukup padat; 2 ringkas proporsional'};
const key=(await readFile('supabase-config.js','utf8')).match(/sb_publishable_[A-Za-z0-9_-]+/)?.[0];assert.ok(key);
const projects=await management('projects');assert.equal(projects.find(p=>p.id===project)?.organization_id,'kwvtdopejvrweqexgbhj');
const fn=(await management('projects/'+project+'/functions')).find(f=>f.slug==='bu-kamad-ai');assert.equal(fn.verify_jwt,true);assert.equal(fn.status,'ACTIVE');
const report={project,version:fn.version,status:fn.status,verify_jwt:fn.verify_jwt,maxRequests:6,retries:0,rubricScale,cases:[],availability:'not-tested',quality:'not-assessed',manualInspection:'pending; synthetic answers never persisted'};
await mkdir('.vercel',{recursive:true});
let stopped=false;
for(const c of cases){if(stopped){report.cases.push({id:c.id,availability:'not-run-after-outage',quality:'not-assessed',rubric:c.rubric});continue;}const history=[];
 for(const [index,prompt]of [c.prompt,c.follow].entries()){
 history.push({role:'user',content:prompt});
 let response,j;try{response=await fetch('https://'+project+'.supabase.co/functions/v1/bu-kamad-ai',{method:'POST',headers:{apikey:key,'Content-Type':'application/json',Origin:'https://mim-redisari.vercel.app'},body:JSON.stringify({messages:history}),signal:AbortSignal.timeout(52000)});j=await response.json();}catch{j={};}
 const item={id:c.id+(index?'-followup':''),http:response?.status||null,provider:j.provider||null,model:j.model||null,availability:response?.ok&&j.mode==='generative'?'available':'unavailable',failures:j.failures||[],rubric:c.rubric,quality:'not-assessed',manualScores:null};
 if(item.availability==='unavailable'){stopped=true;report.availability='outage-observed';report.cases.push(item);console.log(JSON.stringify(item));break;}
 item.words=j.reply.trim().split(/\s+/u).length;item.sentences=j.reply.split(/(?<!\d)[.!?]+(?:\s+|$)/u).filter(s=>s.trim()).length;item.ordinaryLengthCheck=c.id==='teacher'?null:item.words<=65&&item.sentences<=3;item.quality='requires-manual-rubric';report.cases.push(item);console.log(JSON.stringify(item));
 if(process.argv.includes('--inspect'))console.log('\nSYNTHETIC TRANSIENT REVIEW '+item.id+'\n'+j.reply+'\nEND REVIEW\n');
 history.push({role:'assistant',content:j.reply});await new Promise(resolve=>setTimeout(resolve,7000));
 }
}
if(!stopped)report.availability='all-six-available';
await writeFile('.vercel/bu-kamad-assistance-live-proof.json',JSON.stringify(report,null,2));
console.log('LIVE_SUMMARY',JSON.stringify({version:fn.version,availability:report.availability,quality:report.quality,requests:report.cases.filter(c=>c.http!==undefined).length}));
