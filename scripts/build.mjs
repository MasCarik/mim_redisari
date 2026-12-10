import { mkdir, copyFile, cp, rm, writeFile } from 'node:fs/promises';
import { portalConfig, serializePortalConfig } from './portal-config.mjs';
const config = portalConfig(); // Validate before replacing the previous build.
// Explicit allowlist: SQL, internal guides, tests and secrets are never deployed.
const files = ['index.html','profil.html','fasilitas.html','kegiatan.html','galeri.html','inspirasi.html','admin.html','admin.css','admin-live.js','supabase-config.js','_headers'];
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of files) await copyFile(file, `dist/${file}`);
await cp('assets', 'dist/assets', { recursive: true });
await cp('portal', 'dist/portal', { recursive: true });
await cp('edu', 'dist/edu', { recursive: true });
await writeFile('dist/portal/config.js', serializePortalConfig(config));
console.log(config.environment === 'production-open' ? 'PPDB: produksi sepanjang tahun; status layanan diverifikasi oleh server.' : config.environment === 'production-closed' ? 'PPDB: produksi tertutup; login tersedia, pendaftaran terkunci.' : config.supabaseUrl ? 'PPDB: konfigurasi publik backend uji terpasang; koneksi belum diverifikasi.' : 'PPDB: mode pratinjau tanpa backend.');
console.log('Aset publik dibuat di dist. Tidak ada deployment yang dijalankan oleh build.');
