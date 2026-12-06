# Bahan ajar per kelas · hasil operasional

Enam paket awal privat (bukan perangkat semua mapel/semester). Kelas memakai metadata payload, terpisah dari fase A (1–2), B (3–4), C (5–6). Tiga paket lama tetap v2; tambahan kelas 1/4/6 v1. Semua draft tanpa reviewer, 0 terbit, PPDB tertutup.

| Kelas | Judul ringkas | Status |
|---|---|---|
| 1 | Kartu Benda Baik: membaca kata dan berbagi alat | draft v1 |
| 2 | Kebun Baca: memahami cerita dan menghitung bibit | draft v2 |
| 3 | Jeda, Dengarkan, Perbaiki: latihan menjaga perasaan teman | draft v2 |
| 4 | Peta Air Bersama: membaca tabel dan memilih tindakan hemat | draft v1 |
| 5 | Detektif Kemasan: pilih rancangan hemat kertas dengan bukti | draft v2 |
| 6 | Forum Pojok Baca: menimbang bukti dan keputusan adil | draft v1 |

## Penggunaan dan akses

[Login aman](https://mim-redisari.vercel.app/portal/edu/), pilih kelas lalu pratinjau/cetak. Isikan/ganti nama guru pengguna/pengampu, madrasah default MI Muhammadiyah Redisari; NIP/NUPTK, tahun, semester, tanggal dan rombel opsional. Identitas tampil pada salinan, bukan mengganti penulis/reviewer/status/audit. Semua isi dan atribusi tetap dicetak. Gunakan cetak/simpan PDF browser; bukan ekspor Word. Identitas hanya di memori pratinjau, dihapus saat tutup, muat ulang, logout/ganti akun; tidak di URL, penyimpanan browser, transport atau DB. Jangan isi data murid. Cetakan berisi materi privat, simpan aman.

Tidak ada role guru baca tersendiri. Policy existing: author membaca draft miliknya; reviewer membaca materi pihak lain yang submitted/approved/published; publisher membaca approved/published. Pemilik existing dapat membaca keenam draft. Guru lain memerlukan provision akun berizin yang disetujui terlebih dahulu; tidak dilakukan grant/undangan/perubahan policy. Tidak mengklaim semua guru sudah memiliki akses. Tautan tidak memberi akses tambahan.

## Penyimpanan dan batas

[Seed](../scripts/edu-seed-grades.mjs) membaca isi hanya dari penyimpanan lokal ignored; simpan melalui RPC/version/audit existing dalam transaksi dan advisory lock. Rerun dua kali menunjukkan item/versi/snapshot/audit tetap. Tidak mengubah applied migration, Auth, role, review atau publikasi. Isi baru tidak masuk Git/dist. Pemeriksaan pascasimpan awal mengalami HTTP 400 pada jalur readonly untuk agregat fungsi; dipindahkan ke jalur query existing, kemudian semua verifikasi dan rerun lulus.

Original berbantuan AI, belum ditelaah/belum diuji lapangan, bukan materi resmi. Kemenag sebagai landasan nilai dengan batas verifikasi sumber di registri, termasuk beda tahun isi pedoman KBC dan nama berkas. CP/KOM/ISMUBA belum diverifikasi; hak/sumber paket tetap unverified, lisensi kosong dan penyusun manusia belum dikonfirmasi. Reviewer independen belum disetujui; tidak ada self-review atau otorisasi publikasi. Materi resmi tetap menunggu penelaahan pengguna.

## Bukti uji

- Full check: 62 tes unit dan build lulus; preview dibangun ulang production-closed pada server existing 8787.
- Aktual HTTP anonim: 11 assertion, katalog kosong dan tabel/workspace/save/transisi/eskalasi role ditolak.
- Aktual PostgreSQL: 66 assertion RLS dan 21 metadata dalam skema/Auth sintetis terisolasi rollback; bukan publikasi fixture produksi. Baca workspace dan RLS sebagai owner existing: 6 item. Pemeriksaan non-content: enam kelas, kelengkapan field naratif, draft tanpa reviewer, snapshot/audit sesuai versi, 0 terbit, role audit tetap 3, registration_enabled=false.
- Browser simulasi 390/768/1440: enam pilihan kelas, satu kelas saja tampil, detail terpisah, dua kali ganti identitas termasuk teks menyerupai HTML tetap literal, reset, print/PDF dengan status/atribusi, logout/login ulang tanpa identitas tersisa, tanpa transport identitas/storage/overflow/error. Runner regresi katalog/editorial juga lulus pada tiga ukuran.
- Browser backend aktual 390/768/1440: katalog kosong HTTP200, detail aman, shell login/noindex dan konfigurasi tertutup, tanpa error/overflow/storage. Tidak login browser pemilik; alur identitas authenticated hanya simulasi frontend. SQL owner bukan sesi Auth browser.
- Exact SHA produksi diperiksa setelah push melalui [verifikator deployment](../scripts/edu-deployment-verify.mjs), termasuk aset identitas baru, sumber halaman/aset, alias produksi dan katalog kosong. Hasil SHA/READY dilaporkan pada penyelesaian tugas, bukan diasumsikan dari build lokal.
