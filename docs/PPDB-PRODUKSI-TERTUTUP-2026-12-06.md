# Status aktual PPDB — produksi tertutup, 6 Desember 2026

Dokumen ini menggantikan status operasional audit awal. Bukan pernyataan bahwa penerimaan data nyata sudah dibuka.

## Persetujuan terbaru

Pemilik menyetujui jrjoehero@gmail.com sebagai administrator awal sekaligus kontak privasi. Retensi: data pendaftar yang tidak melanjutkan dihapus paling lambat satu tahun setelah periode selesai; siswa diterima dialihkan ke administrasi madrasah sesuai kebijakan berlaku. Jadwal resmi sengaja belum diberikan. Proyek Supabase existing dengan Auth bersama telah disetujui sebelumnya. Tidak ada persetujuan biaya baru dan tidak ada pembelian, proyek berbayar, atau layanan tambahan dibuat.

## Hasil nyata

- Publik: https://mim-redisari.vercel.app/portal/ — HTTP 200 tanpa login Vercel, backend terhubung dalam mode produksi tertutup. Beranda dan halaman admin lama juga HTTP 200.
- Kebijakan: https://mim-redisari.vercel.app/portal/privasi.html — HTTP 200, kontak resmi, tujuan/data/akses/penyedia, retensi, permintaan privasi dan insiden. Versi ppdb-2026-12-06.
- Preview terbaru: https://mim-redisari-guzadwzqy-tka-try-on.vercel.app/portal/ — HTTP 302 SSO. Tidak ada proteksi preview/proyek lain yang dinonaktifkan.
- Deployment produksi: https://mim-redisari-nxc4052ow-tka-try-on.vercel.app (inspeksi Vercel: 2mUHpNrNWmGsoD7jCxDRGnpgFUo7).
- Hanya hasil build aset publik yang diunggah melalui Build Output API. Dokumen privat contoh dan skrip internal diuji HTTP 404. Tidak ada push Git, tidak ada git add massal, tidak ada upload seluruh workspace.
- Cloudflare dan tabel/peran situs lama tidak diubah. Auth bersama tetap memiliki Site URL lama dan semua redirect sebelumnya; hanya callback exact HTTPS https://mim-redisari.vercel.app/portal/ ditambahkan. Tidak menambahkan wildcard atau redirect localhost pada Auth produksi.

## Administrator: undangan pending, bukan confirmed

Pencarian database exact email (case-insensitive) awal tidak menemukan akun tersebut. Undangan aman dikirim sekali melalui API Auth invite setelah callback publik merespons 200. API menerima permintaan; keterkiriman kotak masuk belum dibuktikan. Akun undangan pending telah ditemukan dan dicatat dalam tabel invitation PPDB privat, terikat UUID serta exact email. Tidak ada password yang ditentukan atau direset, dan tidak ada token/link undangan dicetak atau disimpan ke log.

Pemilik membuka email undangan di kotak masuk jrjoehero@gmail.com, memeriksa pengirim/domain, lalu menggunakan tautan ke portal HTTPS. Portal menampilkan pengaturan kata sandi milik pemilik sendiri (minimal 12 karakter), kemudian keluar dan meminta login kembali. Peran admin diklaim backend hanya jika UUID undangan sama dengan sesi dan email akun tepat serta sudah confirmed. Undangan tidak secara otomatis berarti peran admin sudah aktif. Jangan mengirim ulang/reset akun existing tanpa pemeriksaan status terlebih dahulu.

## Pengaman produksi

Migrasi tambahan hanya pada admission: tabel pengunci server dengan registration_enabled=false, trigger penolakan publikasi periode enabled, insert pendaftaran, dan status submitted; fungsi simpan mempertahankan pemeriksaan pemilik/versi/email/periode dan menggunakan versi kebijakan produksi. Browser admin tidak mendapat hak menulis pengunci. Periode tetap nol, aplikasi tetap nol setelah pembersihan fixture. Form wali dan signup dinonaktifkan pada mode produksi tertutup, tetapi login dan recovery akun existing tersedia.

Auth signup global tidak dimatikan karena digunakan situs lama. Karena itu ini bukan klaim bahwa endpoint Auth bersama tidak bisa membuat akun; pengumpulan/pengajuan data anak di backend PPDB tetap ditolak. Unggah dokumen tetap tertutup. Tabel admission dan RLS tidak menggantikan otorisasi situs lama.

## Pengujian yang benar-benar dijalankan

- 30 tes lokal lulus; pemeriksaan sintaks dan build lulus.
- HTTP Auth/RLS live: 22 assertions lulus, ditambah assertion cleanup. Empat akun sintetis login sungguhan; isolasi wali, draft tersembunyi, otorisasi operator/admin, konflik versi, audit, logout, penolakan publikasi oleh admin, penolakan membuka pengunci, serta klaim admin tanpa undangan diuji. Seluruh fixture/peran/akun dihapus.
- Fixture HTTP dimasukkan dalam satu transaksi terpercaya: pengunci sementara true hanya di dalam transaksi yang sama lalu false sebelum commit; tidak ada periode enabled atau jendela pengajuan nyata yang dipublikasikan.
- Smoke Chrome desktop 1440×1000 dan mobile 390×844 lulus di lokal dan domain produksi publik: backend produksi tertutup, signup tersembunyi, form/admin tersembunyi bagi anonim, tanpa error JavaScript, overflow horizontal, atau storage sesi permanen; simulasi status berfungsi.
- Login browser HTTP nyata akun sintetis wali, operator, admin lulus di preview lokal: dashboard sesuai peran, formulir closed, pengelolaan periode admin disabled, logout membersihkan tampilan dan storage. Uji pertama mendeteksi tampilan formulir sementara sebelum lookup peran; diperbaiki dengan menyembunyikan dashboard sampai pemuatan selesai, lalu diuji ulang lulus.
- SQL/RLS transaksi terisolasi telah lulus pada subtask sebelumnya; tidak dijalankan ulang sebagai klaim baru setelah migrasi closed.
- Pemeriksaan readiness terbaru membedakan kesiapan layanan tertutup dari izin pembukaan. Semua pemeriksaan closed lulus, status admin masih pending.
- Belum dibuktikan: penerimaan email inbox nyata, klik undangan oleh pemilik, pengaturan password pemilik, recovery via inbox, expiry/reuse link, dan alur data nyata. Jangan menyatakan semua itu lulus hanya dari respons API.

Screenshot sintetis berada di metadata lokal yang diabaikan Git; tidak disertakan dalam deployment.

## Retensi operasional

Lihat [prosedur retensi manual](PPDB-RETENSI.md). Tidak ada cron penghapusan yang terpasang. Sebelum pembukaan, pengelola memasang kalender pemeriksaan bulanan serta tenggat per periode, inventarisasi ekspor/cadangan dan kebijakan administrasi tujuan. Penghapusan aplikasi beserta audit dilakukan terkontrol, bukan penghapusan akun Auth bersama atau tabel legacy.

## Rollback

Produksi sebelum perubahan: dpl_GzBtouaVqNZWwfvF8SuNuQjJqmxZ, https://mim-redisari-bhgluf16o-tka-try-on.vercel.app. Metadata serta HTML sebelumnya disimpan lokal pada direktori rollback Vercel yang diabaikan Git. Rollback hosting dapat dilakukan melalui dashboard deployment tersebut atau CLI rollback pada proyek mim-redisari/team tka-try-on. Ini mengembalikan situs, bukan membuka PPDB atau mencabut undangan. Pengunci database harus tetap false; jangan menghapus migrasi/tabel untuk rollback halaman. Callback tambahan exact dapat dipertahankan; jangan mengembalikan seluruh konfigurasi Auth dari snapshot yang bisa menimpa perubahan layanan lain.

## Gerbang pembukaan berikutnya

1. Pemilik menyelesaikan undangan dan login admin; konfirmasi keterkiriman serta recovery melalui inbox nyata, tanpa berbagi token/password.
2. Madrasah memberikan judul dan jadwal resmi beserta zona waktu. Tidak membuat periode rekaan untuk memenuhi checklist.
3. Pengelola menetapkan kalender retensi serta administrasi tujuan dan melakukan penerimaan operasional.
4. Review perubahan pembukaan yang terpisah: konfigurasi browser sekarang hanya menerima staging atau production-closed; tidak ada sakelar production-open diam-diam. Aktifkan pengunci server dan periode resmi hanya setelah validasi serta persetujuan, dengan preview/uji ulang. Saat ini tidak ada migrasi pembukaan dijalankan.

Layanan publik tertutup sudah tersedia; jadwal yang belum diberikan bukan blocker untuk penyelesaian deployment tertutup, tetapi tetap merupakan gerbang penerimaan nyata.
