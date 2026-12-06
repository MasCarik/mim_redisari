import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fields,choices,validatePayload,filterItems,isUUID,detailURL,readDetailID,consumeAuthCallback,publicRecords,renderPayload,actionsFor} from '../edu/core.js';
import {createAPI} from '../edu/api.js';
const id = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const payload = () => ({title:'Materi sintetis pengujian',objectives:'Tujuan sintetis',grade:'1',theme:'akhlak',kind:'sumber-ajar',tools:'Alat sintetis',steps:'Langkah sintetis',assessment:'Asesmen sintetis',adaptation:'Adaptasi sintetis',sources:'Sumber sintetis, bukan izin nyata',author:'Identitas sintetis pengujian',license:'CC0-1.0'});
const record = () => ({id,version:1,payload:payload(),published_at:'2026-12-01T00:00:00Z'});
const config = {supabaseUrl:'https://abcdefghijklmnopqrst.supabase.co',publishableKey:'sb_publishable_test'};
const response = (value,status=200) => ({ok:status >= 200 && status < 300,status,json:async()=>value});
test('Edu: payload flat exact, required fields and approved enums',() => {
  assert.deepEqual(Object.keys(payload()),Object.keys(fields));
  assert.equal(validatePayload(payload(),true).valid,true);
  for (const key of Object.keys(fields)) {
    const missing = payload(); delete missing[key]; assert.equal(validatePayload(missing,true).valid,false,key);
    assert.equal(validatePayload({...payload(),[key]:{}},true).valid,false,key);
    assert.equal(validatePayload({...payload(),[key]:''},true).valid,false,key);
    assert.equal(validatePayload({...payload(),[key]:'---'},true).valid,false,key);
  }
  assert.equal(validatePayload({...payload(),author:'',license:''}).valid,true);
  assert.equal(validatePayload({...payload(),author:'',license:''},true).valid,false);
  assert.equal(validatePayload({...payload(),html:'<b>extra</b>'}).valid,false);
  for (const key of Object.keys(choices)) assert.equal(validatePayload({...payload(),[key]:'invalid'}).valid,false);
  assert.equal(validatePayload({...payload(),grade:1}).valid,false);
  assert.equal(validatePayload({...payload(),title:'a'.repeat(181)}).valid,false);
  assert.equal(validatePayload({...payload(),sources:['https://example.org']}).valid,false);
  assert.equal(validatePayload({...payload(),sources:'Teks biasa https://example.org'}).valid,true);
  assert.equal(validatePayload({...payload(),title:'  Judul  '}).data.title,'Judul');
});
test('Edu: filtering combines search, grade, theme and kind without mutation',() => {
  const items = [record(),{...record(),id:other,payload:{...payload(),grade:'6',theme:'literasi-numerasi',kind:'praktik-baik'}}];
  assert.equal(filterItems(items,{search:'  SINTETIS ',grade:'6',theme:'literasi-numerasi',kind:'praktik-baik'}).length,1);
  assert.equal(filterItems(items,{grade:'2'}).length,0);
  assert.equal(filterItems(items,{search:'tak ditemukan'}).length,0);
  assert.equal(items.length,2);
});
test('Edu: detail URL only accepts UUID and discards origin paths, queries and fragments',() => {
  assert.equal(detailURL(id,'https://example.org/portal/#secret'),'https://example.org/edu/detail.html?id='+id);
  assert.equal(readDetailID('?id='+id),id);
  for (const value of ['javascript:alert(1)','../portal/','',null]) { assert.equal(isUUID(value),false); assert.throws(()=>detailURL(value,'https://example.org')); }
  assert.equal(readDetailID('?id='+id+'&id='+other),null);
  assert.equal(readDetailID('?id=%3Cscript%3E'),null);
  assert.throws(()=>detailURL(id,'javascript:alert(1)'));
});
test('Edu: callbacks strip URL before validation, preserve query and reject recovery/invite/duplicates',() => {
  let stripped;
  const history = {replaceState:(_a,_b,url)=>{stripped=url;}};
  const location = {pathname:'/portal/edu/',search:'?x=1',hash:'#access_token=access&refresh_token=refresh&expires_in=3600&type=signup'};
  assert.equal(consumeAuthCallback(location,history).access_token,'access');
  assert.equal(stripped,'/portal/edu/?x=1');
  for (const hash of ['#error=denied&error_description=secret','#type=recovery&access_token=a','#type=invite','#access_token=a&access_token=b','#refresh_token=secret','#access_token=a&refresh_token=b&expires_in=-1']) {
    stripped = null; assert.throws(()=>consumeAuthCallback({...location,hash},history)); assert.equal(stripped,'/portal/edu/?x=1');
  }
  stripped = null; assert.equal(consumeAuthCallback({...location,hash:'#main'},history),null); assert.equal(stripped,null);
});
test('Edu: public records require complete published contract, no invented fallback',() => {
  assert.deepEqual(publicRecords([]),[]);
  assert.equal(publicRecords([record()]).length,1);
  for (const row of [{...record(),published_at:null},{...record(),version:0},{...record(),payload:{...payload(),author:''}}]) assert.throws(()=>publicRecords([row]));
  assert.throws(()=>publicRecords({items:[]}));
});
test('Edu: rendering uses literal text nodes for every field, never source hyperlinks',() => {
  const create = tag => ({tag,children:[],append(...nodes){this.children.push(...nodes);},set textContent(value){this.text=value;}});
  const doc = {createElement:create,createDocumentFragment:()=>create('fragment')};
  const hostile = '<img src=x onerror=alert(1)> https://example.org';
  const fragment = renderPayload(doc,{...payload(),sources:hostile,title:hostile});
  assert.equal(fragment.children.length,Object.keys(fields).length);
  assert.equal(fragment.children[0].children[1].text,hostile);
  assert.equal(fragment.children[9].children[1].text,hostile);
  assert.ok(fragment.children.every(section=>section.children[1].tag === 'p'));
});
test('Edu: separate roles, status guards, reviewer independence, reviewed version',() => {
  const row = {...record(),author_id:id,state:'draft',reviewer_id:null,reviewed_version:null};
  assert.deepEqual(actionsFor(row,['admin'],id),[]);
  assert.deepEqual(actionsFor(row,['edu_author'],id),['edit','submit']);
  assert.deepEqual(actionsFor({...row,state:'submitted'},['edu_reviewer'],id),[]);
  assert.deepEqual(actionsFor({...row,state:'submitted'},['edu_reviewer'],other),['approve']);
  const approved = {...row,state:'approved',reviewer_id:other,reviewed_version:1};
  assert.ok(actionsFor(approved,['edu_publisher'],other).includes('publish'));
  assert.ok(!actionsFor({...approved,version:2},['edu_publisher'],other).includes('publish'));
  assert.ok(!actionsFor({...approved,reviewer_id:id},['edu_publisher'],other).includes('publish'));
  assert.deepEqual(actionsFor({...row,state:'published'},['edu_publisher'],other),['withdraw']);
});
test('Edu REST: configuration explicit, public anonymous, private bearer and logout clear on failure',async () => {
  const calls = [];
  const api = createAPI(config,async (url,options) => { calls.push({url,options}); if (url.includes('/token?')) return response({access_token:'access',refresh_token:'refresh',expires_in:3600}); if (url.endsWith('/logout')) return response({},500); return response([]); });
  await api.rpc('edu_catalog'); assert.equal(calls[0].options.headers.Authorization,undefined);
  await assert.rejects(()=>api.rpc('edu_workspace'));
  await api.login('test@example.invalid','synthetic'); await api.rpc('edu_workspace');
  assert.equal(calls.at(-1).options.headers.Authorization,'Bearer access');
  assert.equal(calls.at(-1).options.cache,'no-store');
  assert.equal(calls.at(-1).options.credentials,'omit');
  await assert.rejects(()=>api.logout()); assert.equal(api.authenticated,false);
  await assert.rejects(()=>api.rpc('arbitrary'));
  for (const cfg of [{},{...config,supabaseUrl:'http://example.org'},{...config,publishableKey:'service_role'}]) { const offline=createAPI(cfg,()=>{throw Error('unexpected');}); assert.equal(offline.configured,false); await assert.rejects(()=>offline.login('a','b')); }
});
test('Edu REST: refresh memory session, callback validation, sanitized errors and 401 cleanup',async () => {
  let expires = 1, reject = false; const calls=[];
  const api = createAPI(config,async (url,options) => { calls.push({url,options}); if(url.includes('/token?')) return response({access_token:'a',refresh_token:'r',expires_in:expires}); return response({},reject?401:200); });
  await api.login('a','b'); expires=3600; await api.rpc('edu_workspace');
  assert.ok(calls.some(call=>call.url.endsWith('grant_type=refresh_token')));
  reject=true; await assert.rejects(()=>api.rpc('edu_workspace'),/Sesi berakhir/); assert.equal(api.authenticated,false);
  await assert.rejects(()=>api.callback({access_token:'bad',refresh_token:'r',expires_in:3600})); assert.equal(api.authenticated,false);
  const broken=createAPI(config,async()=>{throw Error('secret token');}); await assert.rejects(()=>broken.rpc('edu_catalog'),error=>!error.message.includes('secret token') && error.message.includes('offline'));
});
test('Edu: static safety, no drafts, no SDK/storage, noindex management and build allowlist',async () => {
  for (const file of ['edu/core.js','edu/api.js','edu/public.js','portal/edu/workspace.js']) {
    const code = await readFile(file,'utf8'); assert.doesNotMatch(code,/innerHTML|localStorage|sessionStorage|https:\/\/esm\.sh|signUp|resetPassword/);
  }
  const management = await readFile('portal/edu/index.html','utf8'); assert.match(management,/noindex,nofollow/);
  assert.doesNotMatch(await readFile('edu/index.html','utf8'),/noindex/);
  assert.match(await readFile('scripts/build.mjs','utf8'),/cp\('edu', 'dist\/edu'/);
  assert.match(await readFile('.vercelignore','utf8'),/!\/edu\/\*\*/);
  assert.match(await readFile('edu/edu.css','utf8'),/prefers-reduced-motion/);
});
