// Read-only actual external access checks; HTTP success alone is not book/content review.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
async function access(url){
 for(let attempt=0;attempt<3;attempt++){
  try{return await fetch(url,{signal:AbortSignal.timeout(45000)});}
  catch(error){if(attempt===2)throw error;console.log('RETRY_CONNECTION',url);await new Promise(resolve=>setTimeout(resolve,2000));}
 }
}
const source=await readFile('edu/sumber.html','utf8');
const urls=[...source.matchAll(/href="(https:[^"]+)" rel="external noreferrer"/g)].map(m=>m[1]);
assert.equal(urls.length,8);
for(const url of urls){
 const r=await access(url);assert.equal(r.status,200,url);
 const type=r.headers.get('content-type')||'';
 if(type.includes('pdf')){const b=Buffer.from(await r.arrayBuffer());assert.equal(b.subarray(0,5).toString(),'%PDF-');console.log('PASS PDF_ACCESS',url,'200; not full review');continue;}
 const html=await r.text();const title=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim();assert.ok(title,url);
 assert.doesNotMatch(new URL(r.url).pathname,/\/(?:login|signin)(?:\/|$)/i);
 if(url.includes('sikurma')){assert.match(html,/Direktorat KSKK Madrasah/);if(url.includes('/detail/')){assert.match(html,/Umi Kholila/);assert.match(html,/2020/);assert.match(html,/183/);}else assert.match(title,/Buku MI/);}
 if(url.includes('permainan-pohon-besar'))assert.match(html,/Permainan Pohon Besar/i);
 if(url.includes('loma-dan-pendekar-randai'))assert.match(html,/Loma dan Pendekar Randai/i);
 console.log('PASS PAGE_METADATA',url,'200',title,'; not full book access');
}
const download='https://sikurma.kemenag.go.id/portal/Buku/download/Q1ZmVjNhbHAwaGVVMnpNTXBGbE9kZz09';
const r=await access(download);assert.equal(r.status,200);
const reader=r.body.getReader();const first=await reader.read();await reader.cancel();
assert.equal(Buffer.from(first.value).subarray(0,5).toString(),'%PDF-');
console.log('PASS MI_BOOK_PREFIX',download,'200 PDF signature; not login HTML; full download timed out in prior check; no redistribution/license claim');
