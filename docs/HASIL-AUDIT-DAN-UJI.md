# Hasil audit dan pengujian tahap pertama

## Cakupan aktual

Pemeriksaan awal dilakukan terhadap paket sumber lokal dan endpoint publik. Selanjutnya akses GitHub dan akun Cloudflare diverifikasi melalui CLI resmi, dan aset situs dideploy ke Worker produksi. Tidak ada migrasi atau mutasi database yang dijalankan. Sesi dashboard Supabase tidak diakses oleh asisten.

## Jalur infrastruktur

- GitHub: pada kondisi awal folder belum menjadi repositori Git. Kini repositori MasCarik/mim_redisari terhubung, commit awal f244131 sudah diunggah ke cabang main, dan GitHub Actions untuk commit tersebut selesai sukses. Akun MasCarik terverifikasi memiliki izin ADMIN. Branch protection belum diperiksa.
- Cloudflare: akun dan Worker produksi mim-redisari sudah diverifikasi melalui Wrangler. Versi lama tidak memiliki bindings tambahan. Deployment aset produksi berhasil ke versi 21028a64-6120-4169-bc03-49b683ac0224; halaman publik dan header dasar diperiksa setelah deployment. Versi sebelumnya dicatat, tetapi rollback belum diuji. Koneksi otomatis Cloudflare Builds ke GitHub belum diverifikasi. Lihat [catatan deployment produksi](DEPLOYMENT-PRODUKSI.md).
- Supabase: hostname konfigurasi lama gagal di-resolve pada pemeriksaan awal. Pada pemeriksaan ulang 5 Desember 2026, DNS sudah berhasil dan konsisten pada resolver lokal, Cloudflare, serta Google. Pemilik kemudian mengonfirmasi proyek sebelumnya berstatus Paused. Endpoint kesehatan Auth sempat mengembalikan HTTP 521, lalu kembali HTTP 200 dua kali tanpa perubahan kode atau database oleh asisten. Publishable key adalah konfigurasi publik, bukan bukti secret bocor. Kebijakan aktif, grants, akses storage, backup, email, dan fungsi AI belum diaudit pada server.

### Integrasi GitHub–Supabase — konfirmasi pemilik

- Pemilik mengonfirmasi repositori MasCarik/mim_redisari sudah dihubungkan ke Supabase.
- Menurut konfirmasi pemilik, deployment migrasi otomatis tidak diaktifkan; integrasi hanya menghubungkan repositori.
- Pengaturan integrasi dashboard belum diperiksa secara independen oleh asisten. Koneksi repositori bukan bukti migrasi sudah diterapkan atau fitur PPDB sudah aktif.
- Migrasi PPDB tetap khusus lingkungan uji dan belum dieksekusi oleh asisten. Tidak ada push atau perubahan database pada pembaruan catatan ini.

### Pembaruan status Supabase — 5 Desember 2026

- Proyek: tlouagpcnbqatvliwhwb, sesuai dengan [konfigurasi situs](../supabase-config.js:3).
- Penyebab berdasarkan konfirmasi pemilik: proyek sebelumnya dijeda (Paused). Ini menggantikan dugaan sementara gangguan gateway/jaringan; asisten tidak mengakses dashboard untuk memverifikasi riwayat pause/resume secara mandiri.
- Pukul 22:49–22:50 UTC: DNS berhasil; endpoint kesehatan Auth dengan publishable key mengembalikan HTTP 521.
- Pukul 22:50 UTC: endpoint status Storage mengembalikan HTTP 200. Ini bukan bukti akses berkas atau kebijakan storage sudah benar.
- Pukul 22:51:23 UTC (6 Desember 2026, 05:51:23 WIB): endpoint kesehatan Auth mengembalikan HTTP 200 pada dua permintaan berurutan.
- Probe HEAD pada endpoint awal REST dengan publishable key, tanpa sesi pengguna, menghasilkan HTTP 401. Penyebab respons ini belum didiagnosis; hasil tersebut tidak membuktikan tabel sehat maupun rusak.
- Status terakhir yang teramati: konektivitas endpoint kesehatan Auth pulih. Login pengguna, pembacaan tabel, RLS antar akun, serta kesehatan PostgreSQL menyeluruh belum diverifikasi.
- Tidak ada isi tabel/data siswa yang diambil, mutasi database, migrasi, perubahan key, atau deployment selama diagnosis ini. Tidak diperlukan perubahan URL situs untuk memulihkan proyek yang dijeda.

## Perubahan yang tersedia

- Perbaikan pengamatan anchor navigasi beranda.
- Indikator dashboard lama berdasarkan hasil pemuatan data, bukan label terhubung statis.
- Validasi MIME, ekstensi dan ukuran media untuk galeri dan sampul. Ini validasi klien, bukan pengganti validasi server atau pemindaian isi berkas.
- Portal staging responsif, pratinjau tanpa backend, kebijakan pengujian, autentikasi wali, formulir draft, pengajuan, perbaikan, antrean verifikasi, keputusan administrator, pencarian, dan bukti cetak.
- Migrasi terpisah dengan kepemilikan aplikasi, peran penerimaan terpisah dari konten, pembatasan mutasi melalui operasi database, pemeriksaan versi data, status, periode, dan audit perubahan.
- Bucket dokumen privat dipersiapkan tanpa akses klien. Fitur dokumen belum diimplementasikan: tetap dinonaktifkan sampai keamanan unggahan siap.
- Build dengan daftar aset publik eksplisit, header dasar, dan workflow pemeriksaan tanpa deployment otomatis.

## Hasil perintah terakhir

Pemeriksaan lokal berhasil dengan exit code 0:

1. Sintaks skrip dashboard langsung diperiksa.
2. Sintaks skrip portal diperiksa.
3. Tujuh pengujian lulus, nol gagal: navigasi anchor; konfigurasi staging kosong; perilaku pratinjau tanpa backend; tidak ada penyimpanan PII browser dan escaping teks dinamis; pemeriksaan struktur migrasi; validasi media; serta allowlist build dan tidak adanya deployment otomatis.
4. Build berhasil menghasilkan 22 berkas publik.
5. Pemeriksaan rekursif paket hasil build tidak menemukan SQL, PDF, DOCX, atau TXT internal.

Kesalahan sintaks awal pada escaping teks ditemukan saat pemeriksaan, diperbaiki, kemudian seluruh pemeriksaan dijalankan ulang dan lulus. Tes migrasi hanya memeriksa struktur teks: bukan eksekusi SQL, bukan bukti kebijakan akses benar di runtime.

## Belum diuji atau belum selesai

- Eksekusi migrasi PostgreSQL dan pengujian otorisasi langsung menggunakan akun wali A/B, operator, administrator, serta anonim.
- Pengujian email, pemulihan akun, sesi kedaluwarsa, jaringan gagal, dan callback lintas browser.
- Pengujian visual/browser nyata, pembaca layar, kontras, keyboard menyeluruh, serta tampilan cetak.
- Unggah, pemindaian malware, penandatanganan URL, metadata dokumen, retensi, penghapusan data, dan kebijakan storage runtime.
- UI pengelolaan periode, penugasan operator per periode/kelas, pagination server, dan laporan lanjutan.
- Audit fungsi AI server dan pembatasan permintaannya; portal tidak mengirim data PPDB ke AI.
- Keamanan menyeluruh situs lama, termasuk grants dan kebijakan peran yang tidak ada di paket.
- Branch protection GitHub, konfigurasi akun Cloudflare/Supabase, deployment, dan backup/restore. Remote GitHub dan keberhasilan workflow commit awal sudah diverifikasi.
- Edu Hub, komunikasi guru–wali, serta administrasi guru belum diimplementasikan; tampil sebagai roadmap yang diberi label jelas.

## Kesimpulan

Hasil saat ini adalah fondasi PPDB tahap pertama yang dapat dipratinjau lokal dan siap memasuki konfigurasi backend uji, bukan layanan produksi yang sudah terverifikasi. Aktivasi data anak nyata dan deployment produksi tetap diblokir oleh kriteria penerimaan pada [rencana](../plans/pengembangan-bertahap.md) dan [panduan staging](AKTIVASI-STAGING.md).
