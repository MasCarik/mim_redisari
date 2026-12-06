# Sinkronisasi Git dan produksi — 6 Desember 2026

## Audit sebelum push

- Sumber beranda, logo, font lokal beserta lisensi, navigasi, portal PPDB, helper pengujian, dokumentasi, migrasi, profil publik provider dan task editor dipilih secara eksplisit. Dokumen TXT/DOCX/PDF privat di root, berkas root kosong bernama `{`, environment, output deployment dan kredensial tidak disertakan; berkas lokal tidak dihapus.
- Pemeriksaan staged melalui [audit-staged.mjs](../scripts/audit-staged.mjs) tidak menemukan pola rahasia setelah sentinel uji yang sudah diperiksa dikecualikan. Ini pemeriksaan heuristik, bukan jaminan semua pola rahasia terdeteksi. Lockfile cocok dengan dependensi manifest.
- Vercel proyek mim-redisari terhubung ke repositori MasCarik/mim_redisari, branch produksi main. Konfigurasi produksi sebelumnya kosong. Tiga variabel publik PPDB kini dipasang untuk production-closed: mode, URL proyek yang disetujui dan publishable key. Tidak ada service-role atau token administratif dalam browser. Runtime proyek diselaraskan ke Node 22 seperti CI.
- Allowlist unggahan Vercel mencakup migrasi baru dan profil publik yang dibaca tes. Hanya dist diterbitkan; build dan workflow CI tidak menjalankan migrasi.

## Pencegahan replay migrasi

Branch default Supabase tlouagpcnbqatvliwhwb terhubung ke main. Ledger semula hanya mencatat 202612050001, sedangkan migrasi produksi tertutup 202612060001 sudah diterapkan manual. Pemeriksaan baca-saja menemukan kedua tabel baru, kedua trigger pengunci dan kedua fungsi, versi privasi produksi pada fungsi save, serta registration_enabled=false.

Sesudah pemeriksaan definisi, hanya ledger supabase_migrations.schema_migrations diselaraskan dengan version 202612060001, name ppdb_closed_production dan array statements kosong. SQL migrasi tidak dieksekusi ulang. Tidak ada perubahan tabel lama, Auth, jadwal, atau data pendaftar dari penyelarasan ini. Jangan memakai ledger ini sebagai alasan menjalankan ulang migrasi pada produksi. Pada database baru, berkas migrasi tetap menjadi sumber instalasi berurutan.

GitHub CLI tidak tersedia dan API hooks/installations dengan kredensial Git lokal mengembalikan 404; inventaris app GitHub tidak dapat dibuktikan melalui endpoint tersebut. Pemeriksaan branch Supabase dan penyelarasan ledger menangani risiko replay versi yang diketahui tanpa mengubah integrasi proyek lain.

## Pemeriksaan sebelum commit

- 31 tes otomatis dan build lulus; pemeriksaan profil MIM memverifikasi proyek serta organisasi SiBUMDes kwvtdopejvrweqexgbhj.
- Build produksi tertutup lulus dengan publishable key diambil ke memori saja.
- Browser portal desktop/mobile dan 24 kombinasi navigasi (enam halaman, empat lebar layar) lulus di preview lokal; tanpa overflow, error JavaScript atau penyimpanan privat.
- Readiness baca-saja pada sinkronisasi PPDB awal: callback HTTPS exact tersedia, SMTP dikonfigurasi, server terkunci, versi privasi benar, nol periode dan nol aplikasi. Saat pemeriksaan awal itu identitas masih pending. **Pembaruan integrasi Edu:** pemilik kini sudah email-confirmed, diverifikasi ulang pada 6 Desember 2026; tiga peran Edu diberikan eksplisit. Ini tidak mengubah peran admission legacy dan tidak membuktikan peran admin PPDB saat ini. Tidak ada password diubah. Lihat [bukti backend Edu](EDU-BACKEND-2026-12-06.md) dan [panduan operator](EDU-OPERATOR.md).

Push/deployment dan verifikasi live dilaporkan bersama hash commit serta URL immutable setelah operasi berhasil. Layanan tetap tertutup; jadwal resmi, verifikasi inbox/recovery nyata dan kalender retensi manual masih menjadi gerbang pembukaan PPDB, bukan alasan membuka pendaftaran dalam deployment ini.
