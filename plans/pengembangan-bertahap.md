# Rencana pengembangan bertahap MIM Redisari

## Status terbaru — 6 Desember 2026

PPDB telah dipublikasikan sebagai **layanan produksi tertutup**, bukan penerimaan aktif. Backend existing/Auth bersama, administrator/kontak jrjoehero@gmail.com, serta retensi telah disetujui. Undangan administrator dikirim melalui API dan masih pending konfirmasi inbox; tidak ada kata sandi ditentukan/reset. Pengunci server menolak publikasi periode dan pendaftaran; periode serta data nyata tetap kosong. 30 tes lokal, 22 pemeriksaan HTTP Auth/RLS + cleanup, smoke desktop/mobile lokal dan publik, serta login browser peran sintetis lulus. Jadwal resmi menunggu pemilik; recovery inbox nyata dan penerimaan operator tetap gerbang pembukaan.

Bukti dan rollback: [laporan produksi tertutup](../docs/PPDB-PRODUKSI-TERTUTUP-2026-12-06.md). [Prosedur retensi manual](../docs/PPDB-RETENSI.md) belum otomatis. Audit PPDB tahap layanan tertutup selesai; audit/penerimaan pembukaan masih berjalan. Bagian rencana dan temuan awal di bawah adalah histori, termasuk pernyataan lama belum ada repositori/akses backend/izin deployment; bukan kondisi terkini.

## Kesepakatan

Pengembangan dilakukan di lingkungan uji. Prioritas pertama keamanan dan PPDB, disusul Edu Hub, komunikasi guru–wali, dan administrasi guru. Repositori GitHub belum tersedia. Tidak ada izin untuk mengubah deployment atau data produksi secara otomatis.

## Status audit dan bukti

Audit ini merupakan pemeriksaan statis berkas lokal dan pemeriksaan awal konektivitas, bukan sertifikasi keamanan produksi.

| Temuan | Bukti | Tindak lanjut |
| --- | --- | --- |
| Folder bukan repositori Git | Pemeriksaan Git sebelumnya menghasilkan pesan bukan repositori | Siapkan fondasi version control lokal; pembuatan repositori jarak jauh dan koneksi akun memerlukan pemilik |
| Cloudflare merespons HTTP 200 | Pemeriksaan endpoint publik pada sesi audit | Belum memverifikasi bindings, source deployment, domain, izin akun, atau rollback |
| Host Supabase gagal di-resolve | Pemeriksaan endpoint autentikasi pada sesi audit | Verifikasi URL dan status proyek lewat dashboard pemilik; jangan menyimpulkan proyek dihapus |
| Target Cloudflare dalam dokumen tidak konsisten | Catatan konfigurasi menyebut mim-redisari; checklist serah-terima menyebut muddy-bread-43ee | Rekonsiliasi target melalui dashboard sebelum deployment |
| Tautan halaman diperlakukan sebagai selector elemen | [Navigasi beranda](../index.html:333) | Filter tautan anchor lokal sebelum mencari elemen dan tambahkan uji regresi |
| Pemeriksaan unggahan galeri belum memadai | [Unggah galeri](../admin-live.js:196) | Batasi format, ukuran, ekstensi, dan kebijakan storage; jangan menerima SVG atau HTML aktif |
| Label koneksi ditulis tetap | [Panel koneksi](../admin.html:91) | Tampilkan hasil koneksi aktual: memuat, berhasil, gagal, atau belum dikonfigurasi |
| Hak hapus PPDB diberikan kepada operator dalam skrip | [Kebijakan PPDB](../ppdb-operator-permissions.sql:14) | Evaluasi hak minimum; utamakan arsip dan audit, bukan hapus permanen oleh operator |
| Skema dasar PPDB, peran, dan storage belum lengkap | Paket lokal hanya berisi sebagian migrasi | Inventarisasi schema dan kebijakan aktif melalui pemeriksaan baca-saja sebelum migrasi |
| Definisi fungsi AI sisi server tidak tersedia | [Pemanggilan AI](../index.html:619) | Audit autentikasi, pembatasan permintaan, instruksi server, biaya, dan logging sebelum dinyatakan aman |
| Dependensi browser belum dikunci versi lengkap | [Impor SDK](../admin-live.js:2) | Kunci dependensi dan siapkan pemeriksaan otomatis; evaluasi bundling untuk portal |
| Skrip dashboard lokal lama masih ada | [Dashboard lokal](../admin.js:1) | Pastikan pemakaian aktual sebelum mengarsipkan; jangan menyimpan data anak di penyimpanan browser |

Konfigurasi browser berisi publishable key, bukan otomatis sebuah kebocoran secret. Keamanan tetap bergantung pada autentikasi, kebijakan database, dan storage. Pemulihan akun memerlukan pengujian callback, masa berlaku tautan, pembatalan sesi, dan penanganan kegagalan; jangan dianggap selesai hanya karena tombol pengiriman email tersedia.

## Arsitektur sasaran

- Pertahankan situs publik dan dashboard konten lama; lakukan perbaikan terarah.
- Portal layanan responsif terpisah, menggunakan identitas visual hijau–emas dengan tampilan modern, navigasi keyboard, kontras memadai, dan dukungan pengurangan animasi.
- Lingkungan Supabase uji terpisah dari produksi. Gunakan data sintetis, alamat email uji, dan storage privat untuk dokumen.
- Deployment Cloudflare uji terpisah. Jangan menautkan konfigurasi produksi secara default atau mengunggah seluruh paket dokumen internal sebagai aset publik.
- Jalur sasaran: perubahan kode → pemeriksaan otomatis → deployment uji → migrasi uji → uji penerimaan → persetujuan pemilik → deployment produksi terkontrol.
- Rahasia hanya pada secret store server atau CI; browser hanya menerima konfigurasi publik. Tidak meminta token melalui percakapan.
- Mutasi sensitif memakai operasi database terkontrol dengan pemeriksaan aktor, transisi status, dan audit. Menyembunyikan tombol tidak dianggap otorisasi.

## Matriks akses tahap pertama

| Peran | Akses |
| --- | --- |
| Pengunjung | Informasi periode dan persyaratan yang dipublikasikan; tidak membaca identitas pendaftar |
| Wali terautentikasi | Membuat serta membaca aplikasi miliknya; mengedit pada status draft atau perbaikan; mengajukan aplikasi; membuka dokumen miliknya |
| Operator penerimaan | Memverifikasi aplikasi sesuai penugasan; meminta perbaikan; tidak mengubah peran pengguna atau menetapkan keputusan akhir |
| Administrator penerimaan | Mengelola periode, penugasan, dan keputusan; akses terbatas pada kebutuhan penerimaan |
| Administrator sistem | Menetapkan hak akses melalui jalur terpercaya; tidak tersedia pendaftaran peran mandiri |

Peran konten lama tidak otomatis disamakan dengan seluruh hak layanan siswa. Pemetaan peran harus eksplisit dan dapat diaudit. Kepala madrasah, guru, serta keanggotaan kelas ditambahkan pada tahap berikutnya.

## PPDB tahap pertama

1. Informasi penerimaan berasal dari periode yang diaktifkan administrator, bukan tanggal atau kuota rekaan.
2. Akun wali memakai verifikasi email, pemulihan akun yang benar, dan kebijakan pembatasan percobaan. Aktivasi memerlukan konfigurasi pengiriman email di lingkungan uji.
3. Formulir bertahap berisi identitas minimum calon siswa, wali, kontak, asal sekolah, dan persetujuan privasi berversi. Jangan meminta NIK atau dokumen tambahan tanpa kebutuhan yang disetujui.
4. Data draft disimpan ke backend setelah autentikasi; tidak menyimpan data anak secara permanen di browser. Kegagalan simpan harus terlihat jelas.
5. Unggah hanya format yang diizinkan ke bucket privat; periksa ukuran, kepemilikan aplikasi, dan status yang memperbolehkan perubahan. Gunakan tautan unduh berumur pendek setelah otorisasi. Pemeriksaan malware menjadi gerbang aktivasi unggahan dokumen nyata; bila belum tersedia, unggahan nyata tetap dinonaktifkan.
6. Alur status: draft → diajukan → verifikasi → perlu perbaikan → diajukan kembali → diterima, cadangan, atau ditolak. Penguncian dan transisi ditegakkan di server, bukan hanya formulir.
7. Nomor pendaftaran diterbitkan server secara unik dan aman terhadap pengajuan bersamaan. Nomor tersebut bukan kredensial untuk membaca data.
8. Dashboard wali menampilkan status, catatan perbaikan yang boleh dibaca, dan bukti pendaftaran yang bisa dicetak. Pisahkan catatan internal dari catatan untuk wali.
9. Dashboard operator menyediakan antrean, pencarian, filter, verifikasi, dan riwayat perubahan. Ekspor data pribadi tidak aktif secara default.
10. Audit menyimpan aktor, waktu, tindakan, dan perubahan status tanpa menyalin isi dokumen atau seluruh data sensitif tanpa kebutuhan.
11. Retensi dokumen, kontak pengelola data, penghapusan berdasarkan permintaan, dan dasar persetujuan ditetapkan madrasah sebelum penggunaan data nyata.

Gunakan tabel layanan baru atau namespace terisolasi agar pengembangan tidak merusak struktur PPDB lama. Jangan mengimpor data lama otomatis sebelum pemetaan, pencadangan, serta persetujuan pemilik.

## Urutan implementasi

1. Selesaikan inventarisasi lokal dan buat daftar pemeriksaan baca-saja untuk layanan eksternal yang belum dapat diakses.
2. Tambahkan fondasi proyek, dependensi terkunci, pemeriksaan sintaks, pengujian, dan pemilihan aset publik eksplisit. Jangan membuat remote GitHub fiktif.
3. Perbaiki navigasi, status koneksi, serta validasi unggahan situs lama dengan uji regresi.
4. Bangun kerangka portal dan autentikasi wali; keadaan belum dikonfigurasi harus aman dan jujur. Pratinjau tidak boleh mengaku menyimpan data.
5. Buat migrasi non-destruktif, kebijakan database, storage privat, transisi status terkontrol, dan audit.
6. Implementasikan formulir PPDB, pengajuan, pelacakan, verifikasi, perbaikan, keputusan, serta bukti pendaftaran.
7. Siapkan konfigurasi deployment uji, pemeriksaan otomatis, panduan secret, pengujian, dan rollback. Jangan menjalankan migrasi atau deployment produksi tanpa persetujuan.
8. Uji dengan akun dan dokumen sintetis. Catat pengujian yang benar-benar dijalankan terpisah dari pengujian yang tertunda.
9. Lakukan penerimaan bersama madrasah sebelum aktivasi penerimaan atau data nyata.

## Kriteria penerimaan keamanan dan PPDB

- Wali A tidak dapat membaca, mengubah, menghapus, atau menandatangani URL dokumen wali B melalui API langsung.
- Pengunjung anonim tidak membaca aplikasi atau dokumen; registrasi mandiri tidak dapat memperoleh hak operator atau administrator.
- Wali tidak dapat memalsukan pemilik aplikasi, periode, keputusan, nomor pendaftaran, atau metadata audit.
- Operator tidak menetapkan keputusan akhir atau menaikkan perannya; operasi keputusan mencatat aktor dan waktu.
- Pengajuan berulang dan bersamaan tidak menghasilkan nomor ganda atau keputusan yang saling menimpa.
- Periode tertutup dan status terkunci ditolak server meskipun permintaan dikirim di luar UI.
- Dokumen privat tidak tersedia melalui URL publik; format terlarang, ukuran berlebih, dan path lintas pemilik ditolak.
- Konfirmasi email, login, pemulihan, keluar, sesi kedaluwarsa, dan kegagalan jaringan diuji.
- Antarmuka diuji pada layar kecil, navigasi keyboard, pembaca layar dasar, serta pengurangan animasi.
- Situs lama, moderasi, dan dashboard konten tetap berfungsi.
- Tidak ada secret dalam aset publik atau log; backup dan prosedur rollback dibuktikan di lingkungan uji.
- Laporan tidak menyebut produksi aman atau deployment berhasil tanpa bukti aktual.

## Tahap lanjutan

### Edu Hub

Kelas dan tahun ajaran, keanggotaan guru–siswa–wali yang diverifikasi, materi, tugas, pengumpulan, umpan balik, serta pengumuman kelas. Akses materi dan hasil belajar dibatasi keanggotaan; jangan membuka nilai lintas keluarga.

### Komunikasi guru–wali

Percakapan privat berbasis relasi kelas atau anak, otorisasi setiap peserta, lampiran privat, penanda dibaca, preferensi notifikasi, pelaporan penyalahgunaan, dan retensi. Real-time boleh ditambahkan setelah kebijakan akses diuji. Integrasi WhatsApp atau email massal memerlukan persetujuan, penyedia, dan audit tersendiri.

### Administrasi guru

Jurnal mengajar, presensi, perangkat ajar, kalender, pengajuan dokumen, revisi, persetujuan kepala madrasah, dan laporan terkontrol. Asesmen serta rapor memerlukan validasi kurikulum dan format resmi sebelum dikembangkan.

## Batas aktivasi

Pemilik perlu memverifikasi proyek Supabase, target Cloudflare, konfigurasi email, domain callback, kebijakan data, serta mekanisme backup. Repositori GitHub dan integrasi deployment belum tersedia. AI tetap untuk informasi umum; data siswa, dokumen PPDB, dan percakapan privat tidak dikirim ke AI. Pembayaran dan seleksi otomatis berbasis AI tidak termasuk tahap pertama.
