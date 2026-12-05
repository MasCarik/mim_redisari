# Aktivasi lingkungan uji PPDB

## Status

Portal tahap pertama tersedia sebagai implementasi lokal di [portal](../portal/index.html). Belum dideploy; backend belum dikonfigurasi. Tidak ada repositori GitHub atau koneksi akun yang dibuat otomatis. Edu Hub, komunikasi, dan administrasi guru adalah roadmap, bukan fitur aktif.

## Pemeriksaan lokal

Gunakan Node 22 atau lebih baru. Tidak ada dependensi build yang perlu diunduh. Jalankan pemeriksaan dan build melalui perintah pada [manifest proyek](../package.json). Paket hasil build hanya berisi aset terpilih, tidak mencakup SQL, dokumen internal, atau panduan operator. Untuk pratinjau, jalankan server statis lokal pada folder hasil build, lalu buka jalur /portal/. Jangan membuka portal sebagai berkas lokal untuk menguji callback autentikasi.

Build saat ini juga menyalin situs lama dan konfigurasi publik lamanya demi kompatibilitas. Situs lama masih menunjuk backend lama. Jangan menguji mutasi konten lama di staging dengan akun produksi; pengujian itu membutuhkan konfigurasi backend lama versi uji tersendiri. Portal baru tidak memakai konfigurasi lama dan menolak hostname produksi lama yang diketahui.

## Supabase uji

1. Buat proyek Supabase terpisah dengan akun pemilik. Jangan kirim secret melalui chat.
2. Tinjau [migrasi PPDB](../supabase/migrations/202612050001_ppdb_staging.sql), lalu jalankan sekali di proyek uji kosong. Migrasi bersifat transaksional dan bukan skrip idempotent: jangan jalankan ulang pada schema yang sudah terpasang. Jangan jalankan pada produksi atau tabel lama.
3. Aktifkan verifikasi email, kebijakan kata sandi, pembatasan permintaan, dan konfigurasi email pengujian. Pastikan konfigurasi penyedia mendukung kata sandi minimal 12 karakter. Portal tidak menyediakan CAPTCHA; evaluasi CAPTCHA sebelum registrasi publik.
4. Tambahkan URL portal uji yang tepat ke allowlist callback autentikasi. Jangan gunakan wildcard domain produksi. Uji tautan verifikasi serta pemulihan akun end-to-end.
5. Isi URL HTTPS dan publishable key proyek uji pada [konfigurasi portal](../portal/config.js). Jangan memakai secret atau service-role key. Jangan menyalin kredensial proyek produksi yang belum diverifikasi.
6. Buat periode lewat dashboard database pemilik dengan waktu buka/tutup yang benar, lalu aktifkan. Tidak ada periode fiktif otomatis.
7. Daftarkan akun wali A, wali B, operator, dan administrator dengan email uji; verifikasi email. Tambahkan peran petugas pada tabel admission_roles melalui dashboard pemilik. Wali tidak membutuhkan baris peran. Tidak ada endpoint untuk memperoleh peran sendiri.
8. Bucket dokumen dibuat privat tanpa kebijakan akses klien. Unggah/unduh sengaja belum diimplementasikan dan tetap tertutup. Audit kebijakan storage generik yang sudah ada: kebijakan permisif proyek lain tidak boleh memberi akses bucket ini. Penggunaan proyek kosong penting untuk menghindari kebijakan warisan.
9. Pengelolaan periode masih melalui dashboard atau API administrator; UI manajemen periode dan penugasan per periode belum tersedia. Operator yang diberi peran saat ini mengakses semua pengajuan non-draft di proyek uji. Jangan gunakan untuk operasi nyata sebelum model penugasan disepakati.

## GitHub dan Cloudflare

- Buat repositori privat milik madrasah setelah meninjau berkas yang akan dipublikasikan. Jangan unggah berkas rahasia. Fondasi ignore dan workflow pemeriksaan tersedia; riwayat Git, remote, dan branch protection belum dibuat.
- Workflow hanya menjalankan pemeriksaan. Tidak ada token, deployment otomatis, atau migrasi otomatis.
- Bangun paket lalu gunakan [konfigurasi Worker uji](../wrangler.staging.jsonc) dengan alat Wrangler yang dipasang dan dikunci versi oleh pengelola. Konfigurasi bukan bukti Worker sudah dibuat. Jangan memakai target produksi yang namanya belum direkonsiliasi.
- Saat login Cloudflare, cocokkan akun, nama Worker uji, serta sumber aset. Deploy hanya ke Worker uji. Jangan menjalankan deployment tanpa memilih konfigurasi staging secara eksplisit.
- Verifikasi header keamanan pada respons aktual. Kebijakan saat ini menambahkan proteksi dasar; belum merupakan CSP script-src ketat untuk situs lama yang memakai skrip inline.
- Jangan mengunggah seluruh root proyek melalui drag-and-drop: paket root mencakup panduan dan SQL internal.
- Sebelum produksi, catat deployment sebelumnya, backup database, dan uji rollback. Rollback frontend tidak membatalkan migrasi database.

## Uji penerimaan wajib (belum dijalankan pada layanan nyata)

- Wali A membuat, mengedit, dan mengajukan data sintetis. Wali B mencoba membaca aplikasi A dan memanggil operasi simpan/transisi menggunakan ID A: semuanya harus ditolak atau tidak mengembalikan data.
- Permintaan anonim tidak dapat membaca aplikasi, audit, atau dokumen. Wali tidak dapat menulis tabel peran, mengubah pemilik, mengubah nomor pendaftaran, atau memberikan keputusan melalui API langsung.
- Operator memulai verifikasi dan meminta perbaikan; operator tidak bisa menerima atau menolak. Administrator menetapkan keputusan dari status verifikasi saja.
- Kirim dua transisi bersamaan dengan versi sama: hanya satu berhasil. Uji simpan data usang dan penutupan periode saat pengajuan.
- Uji data kosong, tanggal lahir mendatang, telepon tidak valid, periode tertutup, persetujuan tidak dicentang, dan ukuran teks di luar batas.
- Uji nomor pendaftaran tetap pada pengajuan ulang, bukti cetak, catatan perbaikan, maksimal 100 hasil, pencarian, serta tombol muat ulang. Pagination server dan dashboard statistik lanjutan belum tersedia.
- Uji login, verifikasi, pemulihan, kedaluwarsa sesi, keluar, kegagalan jaringan, dan dua akun pada browser berbeda. Sesi portal tidak dipersistenkan di browser: refresh halaman memerlukan masuk ulang.
- Uji XSS melalui nama/catatan, keyboard, pembaca layar, kontras, reduced motion, dan layout 360/768/1440 piksel. Pengujian otomatis saat ini tidak menggantikan uji browser tersebut.
- Pastikan bucket tidak bisa diakses lewat URL publik atau storage API. Jangan aktifkan unggahan nyata sebelum validasi isi berkas, pemindaian malware, kebijakan storage, pembersihan orphan, dan retensi siap.

## Gerbang produksi

Belum siap untuk data anak nyata. Diperlukan: pengujian database/RLS aktual, review schema, penugasan petugas, pengelolaan periode yang disetujui, kebijakan privasi produksi dan kontak nyata, retensi, respons insiden, backup/restore, CAPTCHA/rate limit, serta persetujuan madrasah. Modul lanjutan tidak diaktifkan sebelum penerimaan tahap pertama.
