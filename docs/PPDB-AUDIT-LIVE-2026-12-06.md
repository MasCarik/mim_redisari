# PPDB — audit historis 6 Desember 2026

> **SUPERSEDED untuk kondisi layanan saat ini:** lihat [hasil produksi tertutup terbaru](PPDB-PRODUKSI-TERTUTUP-2026-12-06.md). Bagian di bawah adalah catatan sebelum persetujuan email/kontak/retensi dan sebelum deployment produksi tertutup; jangan gunakan daftar blocker lama sebagai status terkini. Jadwal tetap belum diberikan, dan penerimaan nyata tetap ditutup.

## Status: belum dibuka untuk data pribadi

### Pembaruan setelah persetujuan pemilik

Pemilik menyetujui proyek Supabase existing dengan tabel admission terpisah dan Auth bersama, tanpa biaya tambahan. Email petugas, jadwal, kontak privasi, dan retensi menyusul sebelum pembukaan data nyata. Blocker pilihan backend pada audit awal di bawah sudah teratasi; blocker informasi resmi tetap berlaku.

- Uji HTTP Auth/RLS nyata lulus 19 pemeriksaan, ditambah pemeriksaan pembersihan akun. Empat akun sintetis dibuat melalui API admin hanya untuk uji, login melalui endpoint password, lalu dihapus. Tidak ada email terkirim atau akun petugas nyata dibuat.
- Fixture berada pada periode nonaktif yang sudah tutup; tidak pernah dipublikasikan sebagai jadwal. Data/peran/periode uji dibersihkan, dan tabel PPDB kembali kosong.
- 27 tes lokal lulus setelah perbaikan pemulihan dan pengelolaan periode.
- Smoke browser Chrome desktop 1440×1000 dan ponsel 390×844 lulus: preview aman, formulir/admin tersembunyi, tombol Auth nonaktif, tidak ada error JavaScript, overflow horizontal, atau penyimpanan browser; simulasi status berfungsi.
- Screenshot lokal tersimpan pada direktori metadata Vercel yang diabaikan Git. Belum ada uji browser login/operator penuh atau verifikasi email/pemulihan melalui kotak masuk nyata.
- Pemeriksaan kesiapan baca-saja secara sengaja keluar dengan status blocker: redirect portal belum diizinkan, petugas/periode resmi kosong, kebijakan server masih staging, dan informasi privasi serta uji email belum disahkan.
- Preview online awal terverifikasi mengembalikan 302 ke SSO Vercel. Ini bukan layanan publik tanpa login; proteksi proyek tidak diubah.

Alat pengujian: [HTTP Auth/RLS](../scripts/ppdb-http-test.mjs), [transaksi PostgreSQL](../scripts/ppdb-rls-test.mjs), [smoke browser](../scripts/ppdb-browser-test.mjs), [kesiapan aktivasi](../scripts/ppdb-readiness.mjs).

Preview lokal: http://127.0.0.1:8787/portal/

Deployment preview terbaru: https://mim-redisari-7jwobzuwz-tka-try-on.vercel.app/portal/

Deployment awal: https://mim-redisari-i2s8yl5vi-tka-try-on.vercel.app/portal/

Domain produksi tidak diubah. Deployment menggunakan Build Output API berisi hanya aset publik hasil build; bukan upload seluruh workspace, dokumen internal, atau push Git. Backend portal pada preview tetap nonaktif. Deployment preview mungkin memerlukan login Vercel sesuai pengaturan proteksi proyek.

## Audit live terverifikasi

- Proyek MIM aktif dan organisasi cocok dengan profil yang ditetapkan.
- Empat tabel admission sudah ada sebelum sesi ini; semuanya memakai RLS. Definisi fungsi cocok dengan migrasi staging. Migrasi tidak dijalankan ulang.
- Periode, pendaftaran, dan peran admission masing-masing kosong.
- Akun terautentikasi hanya dapat membaca tabel pendaftaran/audit/peran; mutasi aplikasi melalui fungsi khusus. Periode dibatasi kebijakan administrator.
- SMTP dan alamat pengirim sudah terkonfigurasi. Keterkiriman belum diuji.
- Site URL dan allowlist redirect Auth masih mengarah ke situs Cloudflare lama. Pengaturan ini belum diubah agar situs lama tidak terganggu.
- Konfirmasi email aktif, signup aktif, batas password server 6, CAPTCHA nonaktif. Portal menetapkan minimal 12; kebijakan server belum diperketat karena berdampak lintas situs.
- Hanya branch main ditemukan. Docker lokal tidak tersedia. Tidak ada branch/proyek berbayar dibuat.
- Token profil dibaca ke memori dari Windows Credential Manager; tidak disimpan ke sumber, artefak, maupun log.

## Implementasi dashboard

- Detail data pendaftar dapat dibuka dari kartu, dengan escaping tampilan.
- Antrean mendukung pemuatan bertahap 100 baris, bukan berhenti pada 100 baris. Filter/ringkasan hanya mencakup baris termuat.
- Draft dikecualikan dari antrean petugas; formulir wali disembunyikan bagi petugas.
- Catatan perbaikan melalui dialog berlabel, 5–1000 karakter, baru ditutup setelah backend mengonfirmasi.
- Administrator dapat membuat/mengubah periode, menyimpan tanpa publikasi, dan memublikasikan dengan konfirmasi. Jadwal memakai zona waktu perangkat dan diperiksa ulang backend.
- Perubahan periode memakai pencocokan nilai lama untuk mendeteksi edit bersamaan. Tidak tersedia penghapusan periode agar histori tidak hilang.

## Hasil uji

- 26 tes otomatis lokal lulus; pemeriksaan sintaks dan build berhasil.
- HTTP lokal portal/aplikasi/style berhasil 200.
- Uji integrasi PostgreSQL nyata menjalankan alur wali → operator → perbaikan → wali → operator → keputusan administrator di skema sementara.
- Menguji pemisahan antarwali, draft tidak terlihat petugas, penolakan eskalasi peran, larangan tulis langsung, larangan keputusan operator, catatan terlalu pendek, versi kedaluwarsa, nomor pendaftaran, dan histori audit.
- Semua perubahan uji dibatalkan dalam transaksi. Audit sesudahnya membuktikan tidak ada skema atau pengguna sintetis tersisa.
- Uji ini mengatur identitas JWT di PostgreSQL, BUKAN login HTTP Auth sungguhan. Email verifikasi, reset kata sandi, redirect browser, dan pengalaman operator menyeluruh belum dinyatakan lulus.
- Belum ada klaim pemeriksaan visual browser atau akses publik tanpa autentikasi terhadap preview Vercel.

## Blocker aktivasi nyata

1. Identitas email administrator/operator yang benar dan email uji yang kotak masuknya dapat diakses pemilik belum ditentukan. Jangan membuat akun memakai tebakan.
2. Jadwal resmi/judul periode belum disetujui. Tidak boleh menerbitkan jadwal rekaan.
3. Kontak penanggung jawab privasi, retensi, serta prosedur permintaan koreksi/penghapusan perlu disetujui sebelum versi kebijakan produksi.
4. Pilihan backend perlu disahkan: proyek terpisah untuk isolasi Auth penuh (biaya harus disetujui dahulu), atau proyek existing dengan tabel admission terpisah dan risiko Auth bersama yang dijelaskan.
5. Uji HTTP Auth/RLS lintas akun dan email/recovery belum lengkap. Jangan melepas pengaman produksi hanya karena tes SQL lulus.
6. Konfigurasi produksi eksplisit dan kebijakan privasi produksi belum diaktifkan; guardrail staging tetap dipertahankan.

## Panduan operator saat lingkungan aktif kelak

1. Masuk dengan akun yang diberi peran resmi; jangan berbagi kata sandi.
2. Buka antrean, gunakan pencarian/status. Tekan Muat lebih banyak bila tersedia; ringkasan bukan total madrasah.
3. Buka Lihat data lengkap, lalu Mulai verifikasi.
4. Jika belum sesuai, Minta perbaikan dan tulis instruksi yang spesifik tanpa data pendaftar lain.
5. Wali memperbaiki lalu mengajukan kembali. Administrator menetapkan keputusan setelah verifikasi.
6. Muat ulang jika konflik versi. Jangan menganggap pesan gagal sebagai penyimpanan sukses.
7. Administrator mengatur periode hanya setelah jadwal disetujui. Periksa zona waktu perangkat, status publikasi, waktu buka/tutup.
8. Keluar setelah selesai; data sesi tidak disimpan permanen di browser. Unggah dokumen tetap dinonaktifkan.
