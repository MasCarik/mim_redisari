# Panduan operator Edu Hub

## Keadaan awal yang benar

Pada 6 Desember 2026 identitas pemilik jrjoehero@gmail.com **sudah email-confirmed**, bukan pending. Pemilik memperoleh tiga peran Edu eksplisit; peran admission/PPDB legacy tidak diubah. Tidak ada password diubah, akun kedua dibuat, atau undangan baru dikirim. Rincian bukti dan batas uji: [audit backend](EDU-BACKEND-2026-12-06.md).

Tiga kerangka telah dilengkapi menjadi **draft privat versi 2**, original berbantuan AI, bukan materi resmi atau hasil uji lapangan: Kebun Baca (kelas 2/fase A), Jeda, Dengarkan, Perbaiki (kelas 3/fase B), dan Detektif Kemasan (kelas 5/fase C). Masing-masing memuat kegiatan, LKPD, kunci/rubrik, formatif, diferensiasi, akses dan keamanan dalam 12 kolom existing. Belum disetujui; **0 terbit**. Identitas penyusun manusia dan lisensi belum dikonfirmasi; pemeriksaan sumber/hak tetap unverified. Tidak dipetakan ke CP dengan alasan eksplisit. PPDB tetap produksi tertutup. Jangan menyalin isi draft, file internal atau bukti izin privat ke aset publik.

Halaman [sumber resmi eksternal](../edu/sumber.html) dapat dipakai sekarang: SIBI dan BUDI, termasuk dua tautan langsung bacaan. Itu kurasi tautan pihak ketiga, bukan paket sekolah approved, izin unggah ulang, atau validasi regulasi.

## Akses dan pemisahan tanggung jawab

Buka [ruang kerja](../portal/edu/index.html), masuk dengan password existing. Sesi hanya di memori tab; reload memerlukan login ulang. Edu tidak menyediakan signup/reset password. Jangan menaruh token atau password dalam dokumen, tangkapan layar, tiket atau Git. Halaman noindex bukan pengganti otorisasi backend.

Gunakan **Pratinjau / cetak paket privat** untuk membaca semua kolom dan metadata, lalu **Cetak paket privat**. Hanya paket terpilih dicetak dengan status/versi/peringatan privat; simpan cetakan dengan aman. Tautan telaah pada kartu membuka paket setelah login, bukan bearer link dan bukan pemberian akses. Logout/muat ulang membersihkan pratinjau. Akun reviewer lain belum dapat membaca draft: author perlu menyelesaikan pemeriksaan sumber/hak/penulis/lisensi dan mengajukan terlebih dahulu. Pemilik dapat menelaah draft sekarang, tetapi tidak menyetujuinya sendiri.

Penulis membuat dan menyunting milik sendiri; reviewer menilai pengajuan penulis lain; penerbit menerbitkan versi approved atau menarik publikasi. Peran PPDB/admin/metadata tidak memberi peran Edu. Pemberian/pencabutan peran harus disetujui eksplisit, memverifikasi identitas Auth confirmed, dilakukan melalui transaksi terpercaya dan disertai audit peran; bukan melalui browser.

**Pemilik tidak boleh menyetujui tiga kerangkanya sendiri**, walaupun memiliki ketiga peran. Diperlukan reviewer lain dengan identitas confirmed yang disetujui eksplisit. Agar pemilik bertindak sebagai reviewer, diperlukan penulis lain yang juga confirmed dan disetujui eksplisit. Belum ada identitas kedua yang diprovision. Jangan mengarang identitas, memindahkan kepemilikan, membuat akun pengganti atau melewati pemisahan tugas.

## Alur editorial

1. Penulis melengkapi judul, tujuan, kelas, tema, jenis, alat, langkah, asesmen, adaptasi, sumber/bukti hak, penulis, lisensi. Draft boleh belum lengkap; jangan mengisi placeholder agar lolos validasi.
2. Simpan, tunggu konfirmasi backend. Save menaikkan versi dan membatalkan persetujuan sebelumnya. Muat ulang jika koneksi gagal atau konflik versi; jangan menganggap perubahan tersimpan tanpa konfirmasi.
3. Ajukan review hanya bila seluruh kolom bermakna. Submitted tidak dapat diedit. Penulis dapat menarik submitted/approved dengan alasan, menyunting lalu mengajukan kembali.
4. Reviewer berbeda identitas memeriksa seluruh isi, menggunakan checklist di bawah, lalu menyetujui **versi yang tepat**. Persetujuan mekanis tidak membuktikan mutu atau izin.
5. Penerbit memeriksa status approved, versi review sama, atribusi dan hak masih sah, lalu mengonfirmasi publikasi. Tidak ada publikasi resmi yang diotorisasi dalam integrasi awal ini.
6. Bila ditemukan kesalahan atau izin dicabut, penerbit menarik materi published dengan alasan bermakna. Item hilang dari katalog; URL detail menampilkan tidak ditemukan. Salinan yang sudah dicetak/dibagikan tidak dapat ditarik otomatis. Edit dan review independen ulang diperlukan sebelum penerbitan ulang.

Tidak ada aksi delete/reject, unggahan attachment, atau dashboard arsip/audit pada browser. Arsip versi dan audit immutable tersedia hanya melalui tooling database terpercaya. Jangan menghapus ledger atau mengedit migrasi yang sudah diterapkan. Perubahan backend membutuhkan migrasi baru yang direview dan diuji terisolasi.

## Checklist manusia: pedagogis dan hak

- Tujuan jelas, sesuai kelas dan dapat diamati; alat serta urutan langkah realistis dan aman.
- Asesmen benar-benar mengukur tujuan; adaptasi menjelaskan dukungan kebutuhan murid dan batas penerapan.
- Bedakan rancangan, pengalaman pribadi dan praktik yang memiliki bukti. Jangan menyebut karya/praktik sekolah terbukti tanpa bukti penggunaan dan evaluasi yang sah.
- Pastikan identitas penulis dan atribusi sumber benar. Catat rujukan, pemegang hak, versi/tanggal, cakupan izin untuk publikasi/adaptasi, dan lokasi bukti yang dapat diaudit.
- **Tidak mengasumsikan Creative Commons.** Pilih lisensi hanya bila pemegang hak memang memberikannya. Pilihan izin-tertulis memerlukan bukti izin yang sesuai; pilihan CC memerlukan sumber dan syarat lisensi yang cocok. CC0 pada fixture tes bukan izin materi nyata.
- Kolom sumber akan publik setelah terbit: tulis ringkasan hak/rujukan yang aman; jangan memasukkan email pribadi, tanda tangan, dokumen izin mentah, data murid, kredensial, tautan penyimpanan privat atau informasi sensitif.
- Jika bukti hak atau kecocokan pedagogis belum jelas, tahan pengajuan/persetujuan/publikasi. Kelengkapan teks bukan pengganti pemeriksaan manual.

## Identitas reviewer publik

Detail publik menampilkan versi yang telah direview, waktu terbit, penulis dan isi/lisensi. Kontrak katalog saat ini **tidak** mengirim nama/UUID reviewer, catatan review atau audit privat. Jejak aktor/versi tetap tersimpan di backend privat; tidak boleh membuat nama reviewer fiktif atau menganggap penulis adalah reviewer.

Identitas reviewer publik merupakan pengembangan berikutnya, bukan fitur aktif. Sebelum implementasi: persetujuan reviewer atas nama tampilan publik, kebijakan pencabutan/retensi, kontrak allowlist baru, migrasi baru yang diaudit, serta uji privasi dan review independen. Jangan mengekspos email/UUID Auth atau membuka tabel audit demi memenuhi tampilan publik.

## Pemeriksaan dan pemulihan

Dari root proyek, gunakan verifikasi baca-saja pada [tool produksi](../scripts/edu-production.mjs:9) dengan argumen verify, [uji HTTP anonim](../scripts/edu-http-test.mjs) dan [uji SQL terisolasi](../scripts/edu-rls-test.mjs). Jangan mengulang apply/provision sebagai langkah diagnosis. Uji SQL memakai fixture skema terisolasi dan rollback; bukan publikasi live.

Untuk rollback tampilan, kembalikan sumber frontend yang direview tanpa menghapus tabel/ledger/audit. Jika backend bermasalah, hentikan pekerjaan editorial dan inspeksi melalui tooling terpercaya; jangan menonaktifkan RLS atau membuka PPDB. Panduan pengukuran dan kelas masa depan: [rencana lanjutan](EDU-PENGUKURAN-DAN-RENCANA.md).
