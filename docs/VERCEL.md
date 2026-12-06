# Hosting Vercel MIM Redisari

## Identitas dan konfigurasi

- Akun CLI terverifikasi: jrjoehero-4887.
- Ruang kerja aktif: MIM Redisari, slug tka-try-on, paket Hobby.
- Proyek sekolah: mim-redisari, terpisah dari proyek percobaan tka-tryon.
- Situs produksi: https://mim-redisari.vercel.app
- GitHub: https://github.com/MasCarik/mim_redisari
- Cabang produksi: main.
- Koneksi repositori terverifikasi melalui pemeriksaan proyek Vercel pada 6 Desember 2026.

Konfigurasi vercel.json menjalankan npm run check dan hanya menerbitkan dist. Delapan tes lokal lulus sebelum konfigurasi diunggah dalam commit 1265cf7. Berkas .vercelignore membatasi sumber unggahan CLI; build tetap memakai allowlist aset publik. Migrasi SQL hanya dibaca pengujian, tidak dieksekusi ataupun diterbitkan.

## Verifikasi otomatis

Commit dokumen ini digunakan untuk menguji deployment dari push GitHub setelah koneksi selesai. Status Ready deployment manual sebelumnya tidak membuktikan pemicu Git sudah berjalan. Cocokkan commit GitHub, sumber git, cabang main, target production, serta status Ready sebelum menyatakan deployment otomatis berhasil.

## Batas operasional

- Supabase produksi tetap proyek tlouagpcnbqatvliwhwb; tidak ada perubahan database untuk perpindahan hosting.
- Portal PPDB masih pratinjau staging tanpa koneksi backend; belum siap menerima data nyata.
- Callback email/recovery Supabase dan alur autentikasi menyeluruh belum diuji pada domain Vercel.
- Cloudflare masih aktif sebagai cadangan; penonaktifan memerlukan persetujuan terpisah.
- Ruang kerja MI Muhammadiyah Redisari dengan slug mim-redisari yang sempat dibuat berstatus Pro trial pada pemeriksaan terakhir dan tidak digunakan untuk proyek sekolah. Tidak ada transfer ke ruang kerja tersebut atau pembayaran yang dijalankan oleh asisten.
- Jangan mengunggah kredensial lokal, dokumen internal, atau mengaktifkan migrasi otomatis.
