// Canonical static header: all links remain available without JavaScript.
import {readFile,writeFile} from 'node:fs/promises';
export const pages=[['index.html','Beranda'],['profil.html','Profil'],['fasilitas.html','Fasilitas'],['kegiatan.html','Kegiatan'],['galeri.html','Galeri'],['inspirasi.html','Inspirasi']];
for(const [file] of pages){
 let html=await readFile(file,'utf8');
 const links=[...pages,['portal/','Portal Layanan']].map(([href,label])=>`<a href="${href}"${href===file?' class="active" aria-current="page"':href==='portal/'?' class="service-link"':''}>${label}</a>`).join('\n');
 const header=`<header class="site-header"><div class="container site-nav-wrap">
<a class="brand" href="index.html" aria-label="MI Muhammadiyah Redisari — Beranda"><img src="assets/logo-mim-redisari.png" alt="Logo MI Muhammadiyah Redisari"><span class="brand-name"><strong>MI MUHAMMADIYAH REDISARI</strong><small>Berilmu · Berakhlak · Berkemajuan</small></span></a>
<button class="site-menu-toggle menu-btn" id="menuBtn" type="button" aria-label="Buka menu" aria-expanded="false" aria-controls="mainNav">☰</button>
<nav class="site-main-nav" id="mainNav" aria-label="Navigasi utama">${links}</nav>
<a class="site-contact" href="index.html#kontak">Kontak Madrasah ↗</a>
</div></header>`;
 if(!/<header[\s>]/.test(html))throw Error('Header tidak ditemukan: '+file);
 html=html.replace(/<header\b[^>]*>[\s\S]*?<\/header>/,header);
 if(!html.includes('assets/navigasi.css'))html=html.replace('</head>','<link rel="stylesheet" href="assets/navigasi.css"><script src="assets/navigasi.js" defer></script>\n</head>');
 html=html.replace(/<body\b[^>]*>/,`<body data-site-page="${file}">`);
 if(!html.includes('class="site-admin-access"'))html=html.replace('</footer>','</footer><div class="site-admin-access" aria-label="Akses pengelola"><a href="admin.html">Pengelola Website</a><span>Khusus petugas konten · bukan Portal Layanan PPDB</span></div>');
 await writeFile(file,html);
}
console.log('Navigasi statis enam halaman diseragamkan; Portal Layanan dan Pengelola Website dipisahkan.');
