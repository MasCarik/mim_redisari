# Deployment produksi dan koneksi Git

## Status terverifikasi

Pada 5 Desember 2026 pukul 23:32 UTC (6 Desember 2026 WIB), paket lokal berhasil dideploy melalui Wrangler ke https://mim-redisari.rowokele.workers.dev/.

- Akun Cloudflare: 16e11329581bff66e8e57611b7268f23.
- Worker: mim-redisari.
- Versi hasil deployment: 21028a64-6120-4169-bc03-49b683ac0224.
- Versi sebelumnya sebagai acuan rollback: faf9d363-399b-4163-9d22-a4fb8e8f598c.
- Konfigurasi produksi: [Wrangler](../wrangler.jsonc).
- Tujuh tes lokal, build, dan dry-run lulus sebelum deployment.
- Beranda, admin, portal, dan konfigurasi publik merespons HTTP 200 setelah deployment. Konfigurasi Supabase publik cocok dengan sumber lokal. Header keamanan dasar aktif dan portal memiliki Cache-Control no-store.
- Tidak ada migrasi, mutasi database, atau perubahan kredensial Supabase.
- Portal PPDB tetap pratinjau dengan backend kosong, bukan layanan penerimaan data nyata. Edu Hub, komunikasi, dan administrasi guru tetap roadmap.

## Hubungkan GitHub melalui Cloudflare Builds

Deployment melalui Wrangler tidak otomatis membuat koneksi GitHub. Pemilik perlu menyetujui pemasangan GitHub App Cloudflare melalui dashboard; jangan kirim token melalui percakapan.

1. Buka dashboard Worker produksi mim-redisari pada akun di atas.
2. Buka Settings > Builds / Git integration (nama menu dapat berbeda), lalu hubungkan repositori yang sudah ada, bukan membuat Worker baru.
3. Pilih GitHub dan berikan akses Cloudflare hanya ke repositori MasCarik/mim_redisari.
4. Pilih cabang produksi main dan direktori root repositori.
5. Perintah build: `npm ci && npm run check`.
6. Perintah deploy: `npx wrangler deploy --config wrangler.jsonc`.
7. Jangan isi secret database, service-role key, atau perintah migrasi Supabase. Situs lama memakai konfigurasi publik yang sudah dibundel; portal memakai konfigurasi terpisah dan tetap belum aktif.
8. Catat bahwa menyimpan koneksi dapat langsung memicu build/deployment. Pastikan konfigurasi produksi dan lockfile sudah tersedia di GitHub sebelum menyimpan.
9. Setelah tersambung, periksa log build, commit sumber, Worker tujuan, dan versi deployment. Koneksi otomatis baru dianggap terverifikasi setelah deployment dari Git berhasil.

Workflow GitHub Actions hanya melakukan pemeriksaan; deployment Git dilakukan Cloudflare Builds. Hindari menambahkan jalur deployment kedua yang berjalan bersamaan.

## Rollback frontend

Gunakan riwayat deployment dashboard untuk memilih versi sebelumnya setelah memastikan versi tersebut masih tersedia. Alternatif CLI: `npx wrangler rollback faf9d363-399b-4163-9d22-a4fb8e8f598c --config wrangler.jsonc`.

Rollback frontend tidak memulihkan database. Backup/restore database dan pengujian login/RLS belum dilakukan dalam deployment ini.
