// Canonical static school header. Specialized PPDB/Edu/admin shells stay separate.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export const pages=[['index.html','Beranda'],['profil.html','Profil'],['fasilitas.html','Fasilitas'],['kegiatan.html','Kegiatan'],['galeri.html','Galeri'],['inspirasi.html','Inspirasi'],['portal/index.html','Portal Layanan']];
export const topline='<div class="site-topline"><div class="container"><span>MI Muhammadiyah Redisari · Rowokele · Kebumen</span><span>Madrasah Ibtidaiyah Muhammadiyah</span></div></div>';
export function headerFor(file){
 const prefix=file.includes('/')?'../':'';
 const links=pages.map(([target,label])=>{
  const href=prefix+(target==='portal/index.html'?'portal/':target);
  const active=target===file;
  const classes=[...(target==='portal/index.html'?['service-link']:[]),...(active?['active']:[])];
  return `<a href="${href}"${classes.length?` class="${classes.join(' ')}"`:''}${active?' aria-current="page"':''}>${label}</a>`;
 }).join('\n');
 return `<header class="site-header"><div class="container site-nav-wrap">
<a class="brand" href="${prefix}index.html" aria-label="MI Muhammadiyah Redisari — Beranda"><img src="${prefix}assets/logo-mim-redisari.png" alt="Logo MI Muhammadiyah Redisari"><span class="brand-name"><strong>MI MUHAMMADIYAH REDISARI</strong><small>Berilmu · Berakhlak · Berkemajuan</small></span></a>
<button class="site-menu-toggle menu-btn" id="menuBtn" type="button" aria-label="Buka menu" aria-expanded="false" aria-controls="mainNav">☰</button>
<nav class="site-main-nav" id="mainNav" aria-label="Navigasi utama">${links}</nav>
<a class="site-contact" href="${prefix}index.html#kontak">Kontak Madrasah ↗</a>
</div></header>`;
}
export async function syncNavigation(){
 for(const [file] of pages){
  let html=await readFile(file,'utf8');
  const prefix=file.includes('/')?'../':'';
  // Initial migration of chooser only: keep workspace, service cards and all service links.
  if(file==='portal/index.html'&&!html.includes('class="site-header"'))html=html.replace(/<aside class="sidebar">[\s\S]*?<\/aside>/,topline+headerFor(file));
  else {
   if(!html.includes('class="site-header"'))throw Error('School header missing: '+file);
   html=html.replace(/<header class="site-header">[\s\S]*?<\/header>/,headerFor(file));
   html=html.replace(/<div class="(?:top|topline|site-topline)">[\s\S]*?<\/div>\s*<\/div>/,topline);
  }
  if(!html.includes('assets/navigasi.css'))html=html.replace('</head>',`<link rel="stylesheet" href="${prefix}assets/navigasi.css"><script src="${prefix}assets/navigasi.js" defer></script>\n</head>`);
  html=html.replace(/<body\b[^>]*>/,`<body data-site-page="${file}">`);
  if(!file.includes('/')&&!html.includes('class="site-admin-access"'))html=html.replace('</footer>','</footer><div class="site-admin-access" aria-label="Akses pengelola"><a href="admin.html">Pengelola Website</a><span>Khusus petugas konten · bukan Portal Layanan PPDB</span></div>');
  await writeFile(file,html);
 }
 console.log('Header Beranda disinkronkan ke tujuh halaman publik; shell khusus tidak diubah.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await syncNavigation();
