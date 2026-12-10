import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {headers,questionsFromRows,score,secret,recommendation,csv} from '../portal/asesmen/model.js';
import {createAPI} from '../portal/asesmen/api.js';
const row=['Pecahan','1+1?','2','3','4','5','','A','Dua',2];
const config={supabaseUrl:'https://'+'a'.repeat(20)+'.supabase.co',publishableKey:'sb_publishable_test'};
const response=(body,status=200)=>({ok:status<400,status,json:async()=>body});
const token={access_token:'access',refresh_token:'refresh',expires_in:3600};
test('model memvalidasi format, batas, bobot dan opsi A–D/E',()=>{
 const q=questionsFromRows([headers,row]);assert.equal(q.length,1);assert.equal(q[0].options.length,4);assert.equal(q[0].weight,2);
 const e=[...row];e[6]='6';e[7]='E';assert.equal(questionsFromRows([headers,e])[0].correct,'E');
 for(const r of [[],[headers],[headers.slice(1),row],[headers,...Array(101).fill(row)]])assert.throws(()=>questionsFromRows(r));
 for(const [col,value] of [[0,''],[1,''],[2,''],[7,'E'],[9,0],[9,101],[9,1.5]]){const r=[...row];r[col]=value;assert.throws(()=>questionsFromRows([headers,r]));}
 assert.equal(questionsFromRows([headers,...Array(100).fill(row)]).length,100);
});
test('skor berbobot dan materi tidak menganggap kosong benar; rekomendasi heuristik',()=>{
 const q=questionsFromRows([headers,row,[...row.slice(0,9),1]]);const r=score(q,{'0':'A'});assert.equal(r.score,200/3);assert.equal(r.materials[0].correct,1);assert.equal(r.materials[0].questions,2);assert.match(recommendation(80),/Pengayaan/);assert.match(recommendation(60),/ajarkan ulang/);
 const a=secret(),b=secret();assert.match(a,/^[a-f0-9]{64}$/);assert.notEqual(a,b);assert.match(csv([['=cmd','+x','@x','-1','"x']]),/"'=cmd"/);
});
test('API menolak konfigurasi kosong; tidak mengulang write setelah network failure',async()=>{
 let calls=[];const a=createAPI(config,async(url,options)=>{calls.push({url,...options});if(url.includes('/token'))return response(token);throw Error('offline');});
 await assert.rejects(createAPI().student({}),{kind:'config'});await a.login('guru@test.invalid','synthetic');await assert.rejects(a.teacher('create','id',{}),{kind:'network'});assert.equal(calls.length,2);assert.equal(calls[1].cache,'no-store');assert.equal(calls[1].referrerPolicy,'no-referrer');assert.equal(calls[1].headers.Authorization,'Bearer access');a.reset();await assert.rejects(a.teacher('list'),{kind:'auth'});
});
test('refresh token single flight, followup owner RPC, dan pemetaan konflik',async()=>{
 let clock=0,refreshes=0;const paths=[];const a=createAPI(config,async(url,opts)=>{paths.push([url,JSON.parse(opts.body)]);if(url.includes('password'))return response({...token,expires_in:1});if(url.includes('refresh_token')){refreshes++;await new Promise(r=>setTimeout(r,5));return response(token);}if(url.includes('asesmen_followup'))return response({code:'PT409'},409);return response([]);},()=>clock);
 await a.login('e','p');clock=2000;await Promise.all([a.teacher('list'),a.teacher('list')]);assert.equal(refreshes,1);await assert.rejects(a.followup({p_session:'id',p_code:'S1'}),{kind:'conflict'});assert.equal(paths.at(-1)[1].p_code,'S1');
});
test('reset membuang respons terlambat tanpa menghidupkan sesi kembali',async()=>{
 let resolve;const a=createAPI(config,()=>new Promise(r=>resolve=r));const login=a.login('e','p');a.reset();resolve(response(token));await assert.rejects(login,{kind:'cancelled'});await assert.rejects(a.teacher('list'),{kind:'auth'});
});
test('student payload tidak masuk URL atau Authorization; respons error tersanitasi',async()=>{
 let req;const a=createAPI(config,async(url,options)=>{req={url,...options};return response({code:'42501',message:'private internal'},403);});await assert.rejects(a.student({p_secret:'f'.repeat(64)}),e=>e.kind==='access'&&!e.message.includes('private'));assert.doesNotMatch(req.url,/ffff/);assert.equal(req.headers.Authorization,undefined);assert.equal(JSON.parse(req.body).p_secret.length,64);
});
test('schema akses privat, state machine, secret hash, batas dan hasil server',async()=>{
 const sql=await readFile('supabase/migrations/202612100004_asesmen.sql','utf8');
 for(const s of ['enable row level security','revoke all on','public.guru_member()','owner_id=uid','for update','for share','sha256','>=200','between 1 and 180','between 1 and 100',"s.released and s.state='closed'",'p_version=r.version-1 and p_answers=r.answers','pg_advisory_xact_lock','s.request<>p_data'])assert.ok(sql.includes(s),s);
 assert.doesNotMatch(sql,/grant (select|insert|update|delete|all) on/i);
 const follow=await readFile('supabase/migrations/202612100005_asesmen_followup.sql','utf8');for(const s of ['enable row level security','owner_id=auth.uid()','public.guru_member()','for update','foreign key(session_id,student_code)','r.version<>p_version','length(p_notes)>4000','to authenticated'])assert.ok(follow.includes(s),s);assert.doesNotMatch(follow,/to anon/);
});
test('UI lokal tanpa sink HTML, stockage, URL secret; vendor dan integrasi tersedia',async()=>{
 const app=await readFile('portal/asesmen/app.js','utf8'),excel=await readFile('portal/asesmen/excel.js','utf8'),html=await readFile('portal/asesmen/index.html','utf8');
 assert.doesNotMatch(app,/innerHTML|outerHTML|insertAdjacentHTML|localStorage|sessionStorage|console\./);assert.match(app,/textContent/);assert.match(app,/e\.busy/);assert.match(app,/e\.pending/);assert.match(app,/detailGeneration/);assert.match(html,/no-referrer/);assert.match(excel,/DOCTYPE\|<!ENTITY/);assert.match(excel,/getElementsByTagName\('f'\)/);assert.match(excel,/2\*1024\*1024/);assert.match(excel,/8\*1024\*1024/);assert.match(excel,/sheet1/);assert.ok((await readFile('portal/asesmen/vendor/fflate-LICENSE.txt','utf8')).includes('MIT'));
});
