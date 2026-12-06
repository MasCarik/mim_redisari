// Deploy only compiled public assets, never the source workspace or private guides.
import {readFile,mkdir,rm,cp,writeFile} from 'node:fs/promises';
const project=JSON.parse(await readFile('.vercel/project.json','utf8'));
if(project.projectId !== 'prj_Mb4AKLInhZPn3jIvOomc9AdfCYML') throw Error('Proyek Vercel tidak cocok.');
const cfg=await readFile('dist/portal/config.js','utf8');
const closed=cfg.includes('"environment":"production-closed"') && cfg.includes('"privacyVersion":"ppdb-2026-12-06"') && cfg.includes('https://tlouagpcnbqatvliwhwb.supabase.co');
if(!closed && (!cfg.includes('"supabaseUrl":""') || !cfg.includes('"publishableKey":""'))) throw Error('Deployment hanya mengizinkan preview nonaktif atau produksi tertutup eksplisit.');
const vercel=JSON.parse(await readFile('vercel.json','utf8'));
await rm('.vercel/output',{recursive:true,force:true});
await mkdir('.vercel/output/static',{recursive:true});
await cp('dist','.vercel/output/static',{recursive:true});
const globalHeaders=Object.fromEntries(vercel.headers.find(r=>r.source==='/(.*)').headers.map(h=>[h.key,h.value]));
const portalHeaders=Object.fromEntries(vercel.headers.find(r=>r.source==='/portal/:path*').headers.map(h=>[h.key,h.value]));
await writeFile('.vercel/output/config.json',JSON.stringify({version:3,routes:[{src:'/(.*)',headers:globalHeaders,continue:true},{src:'/portal(?:/.*)?',headers:portalHeaders,continue:true},{handle:'filesystem'}]},null,2));
console.log('Build Output API siap: hanya aset dist; PPDB '+(closed?'produksi tertutup':'nonaktif')+'; tidak ada dokumen internal.');
