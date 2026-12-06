# Integrasi PPDB: Supabase uji dan Vercel

## Lingkup

Portal tetap lingkungan uji untuk data sintetis. Backend situs lama tidak dipakai untuk PPDB baru. Migrasi dan deployment tidak dijalankan oleh proses build.

## Variabel lingkungan Vercel

Pada proyek sekolah yang telah diverifikasi, buka Settings → Environment Variables. Tambahkan hanya untuk target Preview terlebih dahulu:

| Nama | Isi |
| --- | --- |
| PPDB_SUPABASE_URL | URL HTTPS proyek Supabase uji terpisah |
| PPDB_SUPABASE_PUBLISHABLE_KEY | Publishable key proyek uji dengan awalan sb_publishable_ |

Keduanya merupakan konfigurasi publik yang akan dikirim ke browser. Jangan mengisi service-role key, secret key, password database, atau token Vercel. Jangan menaruh token di percakapan atau repositori.

Build menghasilkan [konfigurasi browser](../portal/config.js) versi deployment pada folder hasil build. Sumber konfigurasi lokal tetap kosong. Tanpa dua variabel tersebut, portal tetap mode pratinjau; konfigurasi sebagian atau tidak valid menghentikan build. Proyek produksi lama ditolak secara eksplisit.

Untuk build lokal, gunakan variabel lingkungan terminal yang sama. Build tidak membaca berkas .env secara otomatis. Jangan menganggap preview lokal sudah terhubung hanya karena variabel sudah ditambahkan di Vercel.

## Persiapan database

1. Verifikasi proyek Supabase uji dan pastikan tidak berisi tabel PPDB lama.
2. Tinjau [migrasi PPDB](../supabase/migrations/202612050001_ppdb_staging.sql), lalu jalankan sekali melalui SQL Editor proyek uji. Jangan menjalankan ulang atau menerapkannya ke produksi. Build tidak mengeksekusi SQL.
3. Pastikan tabel admission_periods, admission_roles, admission_applications, admission_audit serta fungsi admission_save dan admission_transition tersedia dengan RLS aktif.
4. Buat periode dengan tanggal yang disetujui. Jangan membuat jadwal penerimaan rekaan. Periode enabled dapat dibaca publik; identitas pendaftar tidak.
5. Buat akun uji terverifikasi. Peran operator/admin hanya ditetapkan pemilik melalui jalur terpercaya, bukan registrasi mandiri.

## Autentikasi dan domain

Aktifkan verifikasi email dan pengiriman email uji. Tambahkan URL lengkap portal deployment uji ke Redirect URLs Supabase, misalnya URL deployment terverifikasi yang berakhir /portal/. Hindari wildcard seluruh domain Vercel. Tambahkan http://127.0.0.1:8787/portal/ bila pengujian callback lokal diperlukan. Pastikan URL yang dipakai konsisten dengan jalur yang dibuka pengguna.

## Verifikasi sebelum aktivasi

- Build dan pengujian lokal lulus.
- Deployment Preview berasal dari proyek dan sumber yang benar.
- Portal menyatakan backend uji merespons hanya setelah pembacaan periode berhasil.
- Verifikasi email, login, pemulihan, keluar, simpan draft, pengajuan, dan bukti cetak diuji menggunakan data sintetis.
- Uji isolasi wali A/B serta pembatasan keputusan operator sesuai [panduan aktivasi](AKTIVASI-STAGING.md).
- Unggahan tetap dinonaktifkan. Tidak memakai data anak nyata sebelum gerbang produksi disetujui.

## Status pekerjaan ini

Jalur konfigurasi build telah disiapkan. Koneksi Supabase aktual, penerapan migrasi, pengujian autentikasi end-to-end, dan deployment Vercel belum dinyatakan berhasil tanpa bukti dari layanan tujuan.
