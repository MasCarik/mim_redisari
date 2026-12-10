import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const read=p=>readFile(p,'utf8');
test('portal, PPDB dan panduan merupakan halaman mandiri tanpa modul silang',async()=>{
 const root=await read('portal/index.html'),ppdb=await read('portal/ppdb.html'),guide=await read('portal/panduan.html');
 assert.doesNotMatch(root,/id="(?:ppdb|panduan|auth-form|connection)"|src="(?:app|config|ppdb-info)\.js"/);
 assert.match(root,/href="ppdb.html"/);assert.match(root,/href="\.\.\/edu\/"/);
 assert.match(root,/href="asesmen\/"/);assert.doesNotMatch(root,/Ruang komunikasi|Belum tersedia/);assert.doesNotMatch(root,/href="#roadmap"/);
 assert.match(ppdb,/id="auth-form"/);assert.doesNotMatch(ppdb,/id="panduan"|id="demo-status"|id="roadmap"/);
 assert.match(guide,/id="demo-status"/);assert.doesNotMatch(guide,/src="(?:app|config)\.js"|id="auth-form"/);
 for(const html of [root,ppdb,guide]){assert.equal((html.match(/aria-current="page"/g)||[]).length,1);assert.match(html,/name="referrer" content="no-referrer"/);}
 const app=await read('portal/app.js');assert.match(app,/redirectTo:location.origin \+ '\/portal\/'/);
});
test('callback lama dibersihkan sebelum dialihkan hanya ke tujuan internal tetap',async()=>{
 const code=await read('portal/legacy-route.js');
 for(const [search,hash,target] of [['','#ppdb','/portal/ppdb.html'],['','#panduan','/portal/panduan.html'],['','#roadmap','/edu/'],['','#access_token=fake&refresh_token=synthetic&type=recovery','/portal/ppdb.html#access_token=fake&refresh_token=synthetic&type=recovery'],['?code=synthetic&redirect=https://evil.invalid','','/portal/ppdb.html?code=synthetic&redirect=https://evil.invalid'],['','#https://evil.invalid',null],['?redirect=https://evil.invalid','',null],['','','',]]){
  const events=[];vm.runInNewContext(code,{URLSearchParams,location:{pathname:'/portal/',search,hash,replace:p=>events.push(['replace',p])},history:{replaceState:(_,__,p)=>events.push(['strip',p])}});
  if(target){assert.deepEqual(events.at(-1),['replace',target]);if(search.includes('code=')||hash.includes('access_token='))assert.deepEqual(events[0],['strip','/portal/']);}else assert.equal(events.length,0);
 }
 assert.doesNotMatch(code,/console\.|fetch\(|localStorage|sessionStorage/);
});
