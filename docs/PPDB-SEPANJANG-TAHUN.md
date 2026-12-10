# PPDB sepanjang tahun — 10 Desember 2026

## Status produksi

- Portal: https://mim-redisari.vercel.app/portal/ppdb.html
- Mode hosting: production-open.
- Pengunci server registration_enabled aktif.
- Periode “PPDB sepanjang tahun” dipublikasikan dengan closes_at kosong, bukan tanggal tutup rekaan.
- Migrasi 202612100001 diterapkan bersama catatan ledger dalam satu transaksi.
- Bu Kamad AI versi 23 telah diterbitkan dengan informasi PPDB sepanjang tahun; verifikasi gateway tetap aktif.

## Alur wali

Buat akun wali, verifikasi email, masuk, lengkapi data dan persetujuan privasi, simpan draft, lalu ajukan dari daftar pendaftaran. Nomor pendaftaran diterbitkan server saat pengajuan. Bukti pengajuan tidak menjamin diterima; keputusan tetap oleh administrator.

## Pengamanan

Tidak ada perubahan konfigurasi Auth, SMTP, peran, RLS, atau hak tulis langsung aplikasi. Status server diperiksa portal sebelum formulir tersedia. Dokumen tetap tidak dapat diunggah. Administrator dapat menetapkan tanggal penutupan jika diperlukan; kosong berarti sepanjang tahun. Retensi periode tanpa penutupan memakai pembaruan terakhir pendaftaran, bukan menunggu periode berakhir; pemeriksaan dan penghapusan tetap manual bulanan.

## Validasi

- 491 pengujian lokal lulus; pengujian build hosting juga lulus.
- 14 assertion PostgreSQL/RLS lulus pada skema terisolasi dengan periode tanpa penutupan; data sintetis dan pengguna uji dibatalkan melalui rollback.
- API publik mengembalikan status aktif dan periode sepanjang tahun dengan HTTP 200.
- Konfigurasi Auth diperiksa: signup dan email aktif, konfirmasi email wajib, SMTP terpasang, callback HTTPS portal diizinkan.
- Keterkiriman email ke kotak masuk wali nyata tidak diuji dalam perubahan ini; konfigurasi SMTP bukan jaminan keterkiriman.

## Operasional

Aktivasi dilakukan melalui scripts/ppdb-year-round.mjs dengan opsi --apply; tanpa opsi tersebut hanya memeriksa status. Skrip memeriksa ledger agar aktivasi tidak diulang. Migrasi tidak dijalankan otomatis oleh build situs.

Panduan lama yang menyebut produksi tertutup merupakan catatan historis sebelum aktivasi ini. Uji HTTP lama yang mengubah pengunci menjadi false tidak boleh dijalankan terhadap produksi yang telah dibuka.
