import { mkdir, copyFile, cp, rm } from 'node:fs/promises';
// Explicit allowlist: SQL, internal guides, tests and secrets are never deployed.
const files = ['index.html','profil.html','fasilitas.html','kegiatan.html','galeri.html','inspirasi.html','admin.html','admin.css','admin-live.js','supabase-config.js','_headers'];
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of files) await copyFile(file, `dist/${file}`);
await cp('assets', 'dist/assets', { recursive: true });
await cp('portal', 'dist/portal', { recursive: true });
console.log('Aset publik staging dibuat di dist. Tidak ada deployment yang dijalankan.');
