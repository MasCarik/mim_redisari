# Hasil audit dan pengujian tahap pertama

## Cakupan aktual

Pemeriksaan dilakukan terhadap paket sumber lokal, respons HTTP publik Cloudflare, serta resolusi host Supabase. Ini bukan audit akses akun GitHub, Cloudflare Dashboard, atau Supabase Dashboard. Tidak ada perubahan produksi atau migrasi database yang dijalankan.

## Jalur infrastruktur

- GitHub: folder sumber awal bukan repositori Git; pengguna mengonfirmasi repositori belum tersedia. Fondasi ignore dan workflow pemeriksaan telah dibuat, tetapi Git belum diinisialisasi dan remote belum dibuat.
- Cloudflare: endpoint publik yang tercatat merespons HTTP 200. Nama target pada dokumen lokal berbeda; bindings, domain, header deployment baru, riwayat versi, dan rollback belum diverifikasi. Konfigurasi Worker uji disediakan, belum dideploy.
- Supabase: hostname konfigurasi lama gagal di-resolve pada pemeriksaan awal. Penyebab belum diketahui. Publishable key adalah konfigurasi publik, bukan bukti secret bocor. Kebijakan aktif, grants, storage, backup, email, dan fungsi AI belum diperiksa pada server.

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
- GitHub remote, branch protection, konfigurasi akun Cloudflare/Supabase, deployment, dan backup/restore.
- Edu Hub, komunikasi guru–wali, serta administrasi guru belum diimplementasikan; tampil sebagai roadmap yang diberi label jelas.

## Kesimpulan

Hasil saat ini adalah fondasi PPDB tahap pertama yang dapat dipratinjau lokal dan siap memasuki konfigurasi backend uji, bukan layanan produksi yang sudah terverifikasi. Aktivasi data anak nyata dan deployment produksi tetap diblokir oleh kriteria penerimaan pada [rencana](../plans/pengembangan-bertahap.md) dan [panduan staging](AKTIVASI-STAGING.md).
