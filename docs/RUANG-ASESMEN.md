# Ruang Asesmen

## Status dan aktivasi

Frontend untuk guru dan siswa **sudah diterbitkan ke Vercel produksi pada 10 Desember 2026**: https://mim-redisari.vercel.app/portal/asesmen/. Deployment otomatis dari GitHub untuk commit fitur `ae50a8c4dd1bf7ca551c55f0835b93cd5b224b20` terverifikasi sukses, target production dan status Ready. Bukti deployment: https://vercel.com/tka-try-on/mim-redisari/9EYn9dfpCPtspBMv29B59Wsx1DNH.

Verifikasi domain produksi: rute asesmen merespons HTTP 200; delapan berkas asesmen (termasuk bundle Excel dan lisensi), halaman portal, serta halaman Ruang Guru cocok dengan sumber commit setelah normalisasi akhir baris. Konfigurasi publik produksi menunjuk proyek Supabase sekolah; konfigurasi bawaan lokal tetap kosong. Build hanya menghasilkan aset statis.

**Backend asesmen belum diaktifkan oleh rilis ini.** Kedua migrasi asesmen hanya disimpan di repositori, tidak dijalankan pada database produksi. Belum ada pengujian integrasi asesmen atau RLS pada PostgreSQL nyata; frontend yang sudah live bukan bukti alur guru/siswa siap menerima data nyata. Uji migrasi pada PostgreSQL sementara yang dapat dibuang, lalu validasi isolasi akses sebelum aktivasi produksi oleh operator.

Urutan aktivasi oleh operator setelah review dan backup:

1. Aktifkan migrasi guru `supabase/migrations/202612070001_guru.sql` dan keanggotaan guru terkonfirmasi sesuai prosedur Ruang Guru.
2. Terapkan `supabase/migrations/202612100004_asesmen.sql` pada database uji terpisah terlebih dahulu.
3. Terapkan `supabase/migrations/202612100005_asesmen_followup.sql` untuk target dan catatan tindak lanjut.
4. Isi konfigurasi publik portal melalui mekanisme build yang ada. Jangan menaruh service-role key dalam browser.
5. Uji dua guru berbeda: daftar, detail, progres dan tindak lanjut tidak boleh menembus kepemilikan. Uji kartu salah, sesi draft, deadline, penutupan dan rilis hasil sebelum penggunaan nyata.

Asesmen tidak bergantung pada migrasi komunikasi. Tidak ada migrasi komunikasi baru atau perubahan layanan lain.

## Alur guru

Masuk dengan akun guru aktif; token/refresh token hanya di memori. Unduh template Excel, isi lembar pertama dengan kolom Materi, Soal, A, B, C, D, E, Kunci, Pembahasan, Bobot. A–D wajib, E opsional; kunci harus tersedia. Bobot bilangan bulat 1–100. Unggah, periksa preview, isi judul, kelas dan durasi, lalu buat draft. UUID dibuat sekali; kegagalan koneksi menawarkan ulang UUID dan payload yang sama. Pembatalan kiriman lokal tidak membatalkan transaksi yang mungkin sudah berhasil; periksa daftar sebelum membuat ulang.

Batas: 1–100 soal, maksimal 200 peserta/sesi, durasi 1–180 menit. Impor hanya `.xlsx` maksimal 2 MB; ukuran arsip terurai total maksimal 8 MB, setiap entri maksimal 4 MB. Parser hanya membaca sheet1/shared strings; rumus dan deklarasi DTD/entity XML ditolak. Tidak mendukung gambar, formula, soal esai atau evaluasi rumus. Format template harus dipertahankan.

Tambah peserta dengan kode pseudonim konsisten lintas sesi dan label panggilan. Rahasia acak 32 byte/64 hex dibuat di browser; server menyimpan hash SHA-256, bukan rahasia. Unduh setiap kartu teks secara individual dan serahkan secara privat. Kartu tidak memuat rahasia dalam URL. Kartu hanya dapat diunduh selama masih berada di memori tab pembuat; reset/reload menghapusnya. Rahasia lama tidak dapat diminta ulang dari server. Bila kartu hilang, jangan membocorkan kartu peserta lain; buat sesi pengganti melalui prosedur madrasah. Belum ada fitur rotasi rahasia.

Status hanya draft → open → closed, tidak dapat dibuka ulang. Peserta ditambahkan hanya saat draft. Menutup sesi menghentikan semua pengerjaan. Rilis terpisah hanya setelah closed; siswa baru dapat melihat skor, kunci dan pembahasan setelah rilis. Daftar sesi memakai cursor 25 baris/halaman. Laporan memberi skor berbobot dan rincian jumlah soal/benar/persen per materi; peserta belum selesai tidak diberi skor. CSV menetralkan awalan formula.

Target default 75 hanyalah heuristik yang dapat diubah 1–100. Catatan maksimal 4000 karakter, disimpan server per sesi/kode/materi dengan versi optimistis, akses hanya guru pemilik. Jika gagal, ulang payload yang sama; jika konflik, muat ulang catatan sebelum mengedit. Hindari diagnosis, identitas lengkap, NISN, data kesehatan atau informasi sensitif. Progres merangkum maksimal 50 sesi selesai terbaru untuk kode yang sama milik guru itu sendiri. Jangan memakai ulang kode untuk anak berbeda.

## Alur siswa dan koneksi

Masukkan UUID sesi, kode dan rahasia secara manual; tidak menerima kredensial dari URL. Tombol mulai/lanjutkan memanggil server dan memulai deadline saat akses pertama; reload tidak mereset waktu. Jawaban dan soal hanya di memori. Reload memerlukan kartu lagi; jawaban yang sudah tersimpan dipulihkan dari server.

Autosave memakai satu permintaan aktif, snapshot payload dan versi. Perubahan saat permintaan berlangsung masuk antrean berikutnya. Network failure tidak mengulang otomatis: status BELUM PASTI TERSIMPAN dan tombol ulang mengirim payload persis sama. Konflik versi menghentikan simpan sampai pengguna mengonfirmasi pemuatan versi server (membuang perubahan lokal). Submit memerlukan konfirmasi dan menunggu antrean serial. Server adalah penentu deadline, status dan skor; timer browser hanya tampilan tersinkron berdasarkan waktu server, bukan pengaman. Jawaban terlambat tidak dapat mengubah pekerjaan yang sudah selesai.

Koneksi diperlukan; tidak ada mode offline. Jangan tutup tab sebelum status simpan/submit terkonfirmasi. Jika batas waktu habis saat koneksi terputus, jawaban yang belum sampai ke server tidak dijamin masuk. Hasil belum dirilis tidak muncul walaupun siswa sudah submit. Tekan periksa rilis hasil setelah guru menutup dan merilis sesi.

## Privasi dan batas interpretasi

Tidak ada token, rahasia, soal atau jawaban pada localStorage/sessionStorage. Reset menghapus memori UI dan token; kartu unduhan tetap berada di perangkat, sehingga harus dikelola/dihapus sesuai kebijakan madrasah. Browser bersama harus ditutup/reset setelah digunakan. Jangan unggah soal berisi data sensitif. Tidak ada tautan berbagi hasil publik.

Semua tabel asesmen memakai RLS tanpa grant baca/tulis langsung untuk klien. RPC guru memeriksa keanggotaan aktif, akun terkonfirmasi, kepemilikan dan lock; siswa memakai kombinasi sesi/kode/hash rahasia. Catatan tindak lanjut memakai foreign key peserta dan pembatasan materi sesi. Audit mencatat tindakan, bukan isi catatan atau rahasia. Tetapkan kebijakan retensi/penghapusan melalui operator sebelum produksi; UI belum menyediakan penghapusan data. Untuk layanan publik gunakan juga pengendalian laju permintaan pada lapisan gateway; kartu rahasia bukan pengganti pengawasan perangkat atau perlindungan DDoS.

Skor per materi adalah evidence dari sampel soal, bukan diagnosis, klaim kausal, atau ukuran kemampuan tetap. Jumlah soal kecil, bobot, kesulitan, bantuan orang lain dan kondisi pengerjaan memengaruhi hasil. Progres lintas tes tidak otomatis sebanding. Tindak lanjut harus diverifikasi melalui observasi guru, percakapan dan asesmen ulang yang sesuai.

## Verifikasi lokal

- `node scripts/asesmen-vendor.mjs`: bundle fflate lokal beserta lisensi MIT.
- `node --test tests/asesmen.test.mjs`: model, API, kontrak schema dan keamanan UI.
- `node scripts/asesmen-browser-test.mjs`: browser Chrome melalui Playwright cache lokal, backend tiruan dan server statis sementara, tanpa database produksi.
- `npm test`, `npm run build`, dan pemeriksaan sintaks modul asesmen.

Hasil lokal 10 Desember 2026: seluruh **499 tes lulus** (termasuk delapan tes asesmen); build berhasil dengan konfigurasi staging kosong. Browser Chrome pada lebar 1440 dan 390 lulus untuk template/parser XML, pembuatan sesi, peserta/kartu unduhan, catatan server tiruan, autosave serial, retry payload identik, konflik versi/pemulihan, submit, rilis hasil, reset saat respons tertunda, serta pemeriksaan XSS, storage dan overflow. Pemeriksaan sintaks modul asesmen berhasil.

Tes kontrak SQL statis dan browser tiruan **bukan** bukti migrasi telah diterapkan atau RLS telah diuji pada PostgreSQL nyata. Aktivasi dan pengujian integrasi database tetap wajib sebelum peluncuran.
