# Ruang Guru — riset primer sumber, 7 Desember 2026

## Cakupan dan hasil

Riset HTTP/PDF nyata dilakukan 7 Desember 2026 pukul 08:48–09:00 UTC (15:48–16:00 WIB). **Tujuh PDF resmi berhasil diunduh penuh dan dibaca pada bagian yang dicatat**, bukan hanya diperiksa judul atau penanda PDF. Satu entri PKKM adalah hasil pencarian resmi, **bukan instrumen yang terverifikasi**.

Registry bukti: [supabase/guru-references.json](../supabase/guru-references.json). Registry sengaja tidak ditempatkan pada portal atau aset publik. Tidak ada integrasi aplikasi, perubahan backend/UI/BuKamad, build, deployment, staging Git atau commit dalam subtugas ini.

## Metode dan batas pembuktian

- Unduhan memakai HTTP melalui Node; body respons ditampung penuh. Dicatat URL permintaan/akhir, status, MIME, jumlah byte, waktu selesai UTC dan SHA-256 atas **byte unduhan aktual**. Hash bukan hash URL atau teks ekstraksi.
- PDF, HTML, hasil ekstraksi, render gambar dan OCR berada di subdirektori **guru-primary-sW0b9s pada temp OS**, bukan workspace, portal, aset, atau jalur build. Artefak tersebut sementara dan tidak dibutuhkan aplikasi. Registry menyimpan bukti akses sehingga tidak bergantung pada keberadaan temp selamanya.
- PyMuPDF mengekstrak lapisan teks. Pindai KMA/KBC dirender 144 dpi lalu dibaca dengan Tesseract.js model bahasa Inggris. Model dan dependensi OCR berada di temp; PyMuPDF dipasang pada lingkungan Python pengguna. Manifest/dependensi proyek tidak diubah.
- Nomor halaman di bawah adalah **halaman PDF, dihitung dari 1**. Berhasil mengekstrak seluruh dokumen tidak berarti seluruh halaman ditelaah substansinya. OCR bukan pemeriksaan visual penuh, validasi tanda tangan digital, atau pengesahan identitas hukum.
- Tingkat verifikasi dibedakan antara teks PDF primer parsial, OCR primer parsial, konflik identitas, serta pencarian resmi saja. Bukti percobaan jaringan, termasuk 404/405, dicatat terpisah dalam registry.
- **Tidak mengklaim sumber-sumber ini pasti paling terbaru atau belum diganti sampai 7 Desember 2026.** Penelusuran perubahan/pencabutan/konsolidasi dan panduan teknis tidak menyeluruh. HTTP 200 dan tercantum di situs resmi tidak cukup untuk klaim tersebut.

## Identitas dan bukti unduhan

Seluruh PDF berikut memberikan HTTP 200 dan penanda PDF. Tanggal di tabel adalah **penetapan yang benar-benar terbaca**, bukan inferensi nama berkas.

| ID | Identitas yang dapat dicatat | Penetapan | Halaman | Byte | Selesai unduh (UTC) |
| --- | --- | --- | ---: | ---: | --- |
| kma1503 | KMA 1503 Tahun 2025 | 22 September 2025, OCR h.4 | 72 | 4.668.890 | 2026-12-07 08:48:33.943Z |
| kbc | Pedoman KBC; nomor/tahun final belum dipastikan | Teks h.3: 31 Maret 2026 | 24 | 5.108.571 | 2026-12-07 08:48:37.390Z |
| proses | Permendikdasmen 1 Tahun 2026 | 2 Januari 2026, h.9 | 9 | 1.443.190 | 2026-12-07 08:48:30.269Z |
| skl | Permendikdasmen 10 Tahun 2025 | 10 Juni 2025, h.12 | 12 | 828.687 | 2026-12-07 08:48:29.787Z |
| isi | Permendikdasmen 12 Tahun 2025 | 10 Juli 2025, h.5 | 50 | 1.164.449 | 2026-12-07 08:48:30.082Z |
| penilaian | Permendikbudristek 21 Tahun 2022 | 26 April 2022, h.9 | 9 | 121.655 | 2026-12-07 08:48:28.817Z |
| ban-instrument | Kepmendikbudristek 246/O/2024 | 19 Juni 2024, h.3 | 17 | 162.170 | 2026-12-07 08:59:59.951Z |

Pengundangan Permendikbudristek 21/2022 terbaca **28 April 2022**, BN 460/2022. Pengundangan standar proses, SKL dan isi menghasilkan glyph pengganti/tidak terbaca pada ekstraksi; tanggal pengundangannya sengaja kosong. Catatan sesi lama tidak dipakai mengisi kekosongan tersebut.

| ID | SHA-256 byte PDF aktual |
| --- | --- |
| kma1503 | e944daf3879d85cd7264003e1c1d028e8c8bcef7916fe71d2bd0ba93e1675f71 |
| kbc | e637aad39abca5315642b7f2bd77a454e89b91923247272babed2f857b9d10b4 |
| proses | 4438bf42fe4c5624cea5514284fb08a68fbd44b91860b82fff102ebbd452b857 |
| skl | 08a07d2facbdb41a134a054b033e7eb6890e81d59c90299cc00c1f04b949c1ad |
| isi | bb83e2e74cf298381282487740fded308ce5560946ab9c8228284626122ff44e |
| penilaian | 8b8a279bbdf323af0711f97c82f0ef51f313fbd82994ba575244e4a8a2427133 |
| ban-instrument | bd08810dc18762ba168b48024f247e5eaa357c4a600b2960b1d7456a648d09b6 |

## Bagian yang benar-benar terbaca

### 1. KMA 1503 Tahun 2025

[Sumber PDF JDIH Kemenag](https://jdih.kemenag.go.id/yzxkthpo/regulation/keputusan-menteri-agama-1503-2025_260409.pdf).

OCR dibaca h.1, 3–5, 14, 18–23; teks langsung h.4 dan 72. Tidak mengeklaim pembacaan seluruh 72 halaman.

- Diktum KESATU–KETIGA, h.3: kerangka dasar dalam Lampiran I; Lampiran I keputusan 450/2024 diubah dengan materi Lampiran II keputusan ini. Kerangka menyebut pembelajaran mendalam dan KBC.
- Diktum KETUJUH, h.4: KMA 450/2024 tetap sah dan berlaku **sepanjang tidak bertentangan** dengan keputusan ini. Tidak tepat menyebut seluruh 450/2024 dicabut.
- Lampiran I H, h.14: KBC menjadi jiwa intrakurikuler, kokurikuler, ekstrakurikuler serta budaya/iklim madrasah. Kerangka 5-5-5 memuat tujuan, Panca Cinta dan lingkungan belajar.
- Lampiran II, h.18, 22–23: CP berkaitan kompetensi akhir fase; kokurikuler menguatkan/memperdalam/memperkaya intrakurikuler dan memperhatikan konteks serta sumber daya. Tidak disederhanakan menjadi “P5RA hanya berganti nama menjadi KBC”.
- Penutup h.72: madrasah dapat mengembangkan kurikulum sesuai visi, misi, tujuan dan kondisi masing-masing dengan perbaikan berkelanjutan.

Tabel beban belajar, keseluruhan CP, dan semua petunjuk implementasi tidak ditetapkan dari sampel ini.

### 2. Pedoman KBC — konflik tahun dipertahankan

[Sumber PDF JDIH Kemenag](https://jdih.kemenag.go.id/yzxkthpo/regulation/keputusan-menteri-agama-512-2025_260608.pdf).

- URL/nama berkas menyatakan **512-2025**, tetapi OCR baru h.1 dan 4 membaca **NOMOR 512 TAHUN 2026**. Teks langsung h.3 membaca **31 Maret 2026**. Konflik tersebut belum diklarifikasi penerbit; nomor/tahun normatif final **tidak diisi**. Pembacaan OCR dicatat sebagai observasi, bukan kepastian hukum.
- OCR h.1–6 dan teks langsung h.3, 24 dibaca. Diktum KESATU–KEEMPAT h.2 menjelaskan pendidikan nilai terintegrasi lewat program kurikuler dan pembudayaan nilai, mencakup keteladanan, kebijakan dan lingkungan aman/inklusif.
- Lampiran BAB I B–D, h.5–6: tujuan karakter, empati sosial/ekologis, kebangsaan dan cinta ilmu. MI tercantum dalam cakupan. Definisi KBC adalah pendidikan nilai yang diintegrasikan menyeluruh, bukan daftar CP mapel tersendiri.
- Evaluasi/penutup h.24: hasil pemantauan untuk perbaikan strategi, kebijakan, perangkat dan kapasitas pendidik; cinta menjadi dasar pembelajaran maupun budaya satuan pendidikan.

Halaman 7–23 belum ditelaah; tidak diturunkan kewajiban template modul tertentu dari pedoman ini.

### 3. Standar proses — Permendikdasmen 1/2026

[Sumber PDF peraturan.go.id](https://peraturan.go.id/files/Permendikdasmen-no-1-tahun-2026.pdf). Teks h.1–9 dibaca.

- Pasal 2–3, h.3: perencanaan, pelaksanaan dan penilaian proses; berkesadaran, bermakna, menggembirakan.
- Pasal 4–8, h.3–4: dokumen perencanaan **paling sedikit** memuat tujuan, langkah dan penilaian/asesmen. Tujuan mempertimbangkan karakteristik murid dan sumber daya; teknik/instrumen sesuai tujuan.
- Pasal 9–12, h.4–6: lingkungan aman/nyaman/inklusif; pengalaman memahami, mengaplikasi, merefleksi; praktik pedagogis, kemitraan, lingkungan dan teknologi.
- Pasal 15–19, h.6–8: penilaian proses/refleksi pendidik, serta peran sesama pendidik, kepala satuan pendidikan dan/atau murid dengan ketentuan masing-masing pasal. Jangan mencampurkannya dengan asesmen hasil belajar murid atau PKKM kepala madrasah.
- Pasal 20–21, h.8: mencabut Permendiknas 3/2008 dan Permendikbudristek 16/2022; mulai berlaku saat diundangkan. Tanggal pengundangan belum terbaca pada metode ini.

**Implikasi editorial, bukan kutipan kewajiban baru:** perangkat guru dibuat adaptif sesuai tujuan dan konteks, dengan komponen minimum yang relevan. Pasal-pasal yang terbaca tidak membuktikan satu format platform, satu jumlah halaman, atau seluruh lampiran universal wajib.

### 4. SKL — Permendikdasmen 10/2025

[Sumber PDF peraturan.go.id](https://peraturan.go.id/files/Permendikdasmen-no-10-tahun-2025.pdf). Bagian ditelaah: h.1, 3–4, 6–7, 11–12.

- Pasal 4, h.3–4: delapan dimensi profil lulusan — keimanan/ketakwaan, kewargaan, penalaran kritis, kreativitas, kolaborasi, kemandirian, kesehatan, komunikasi. Ini capaian akhir jenjang, bukan perintah memuat semua dimensi di setiap lembar ajar.
- Pasal 6–7, h.6–7: SD/MI dan sederajat disebut eksplisit; kompetensi mencakup karakter, literasi/numerasi, kolaborasi, pengaturan diri, kesehatan dan komunikasi.
- Pasal 12–13, h.11: mencabut 5/2022 dan berlaku saat diundangkan. Tidak mengubah SKL menjadi pemetaan CP semua kelas secara otomatis.

### 5. Standar isi — Permendikdasmen 12/2025

[Sumber PDF peraturan.go.id](https://peraturan.go.id/files/Permendikdasmen-no-12-tahun-2025.pdf). Bagian ditelaah: h.1–5 dan Lampiran II h.10–16.

- Pasal 6–7, h.4: pendidikan dasar dalam Lampiran II; koordinasi penyusunan muatan agama dan kewenangan daerah untuk muatan lokal.
- Pasal 8–9, h.5: mencabut 8/2024 dan berlaku saat diundangkan.
- Lampiran II A–B, h.10–16: fleksibilitas dan diferensiasi lingkup materi; bagian SD/MI memuat rumpun/muatan pelajaran. Contoh matematika h.15 meliputi bilangan, operasi, pola, spasial, pengukuran dan data; bukan urutan CP per kelas.

Bagian kebutuhan khusus h.16 hanya awal; sisa Lampiran II dan Lampiran III belum ditelaah penuh. Tidak menyimpulkan jadwal, jam atau urutan materi dari standar isi saja.

### 6. Penilaian — Permendikbudristek 21/2022

[Sumber PDF peraturan.go.id](https://peraturan.go.id/files/bn460-2022.pdf). Bagian ditelaah: h.1 dan 3–9; ringkasan utama Pasal 9–12.

- Pasal 9, h.5–6: formatif memantau/memperbaiki pembelajaran dan mengevaluasi tujuan; sumatif pendidikan dasar/menengah menilai pencapaian untuk dasar kenaikan/kelulusan, dibanding kriteria ketercapaian tujuan.
- Pasal 10–12, h.6–7: pertimbangan laporan kemajuan dan pedoman mekanisme penilaian. Tidak dibaca sebagai perintah bahwa **setiap bahan ajar** wajib sekaligus memuat formatif dan sumatif atau satu rubrik universal.

Belum membuktikan tidak ada regulasi pengganti sampai tanggal riset.

### 7. BAN-PDM — Lampiran II instrumen SD/MI

[Indeks resmi unduhan](https://ban-pdm.id/documents) → pencarian instrumen pada layanan daftar resmi → [PDF Kepmen 246/O/2024](https://ban-pdm.id/documents/download/1720674890_81659f281e6bee599f2a.pdf). Daftar diakses melalui POST mengikuti formulir/CSRF situs; GET awal layanan daftar menghasilkan 405, lalu metode yang sesuai berhasil 200. Tidak ada bypass autentikasi.

Teks h.1–3 dan **Lampiran II h.6–7** dibaca:

- Diktum KESATU huruf b menunjuk instrumen SD/MI atau bentuk lain sederajat dalam Lampiran II.
- Empat komponen: kinerja pendidik pada pembelajaran berpusat peserta didik; kepemimpinan kepala satuan pendidikan; iklim lingkungan belajar; kompetensi hasil pembelajaran lulusan/peserta didik.
- Butir 1–4: dukungan sosial emosional, kelas aman/nyaman, pembelajaran efektif/bermakna serta pengembangan karakter/kompetensi.
- Butir 5–14: refleksi/pengembangan profesional, kolaborasi, anggaran, sarana, kurikulum, kebinekaan, inklusi, keamanan psikis, keselamatan dan kesehatan. Komponen hasil belajar diperhitungkan dari analisis asesmen nasional.

Ini instrumen **akreditasi institusi**: adanya komponen kepemimpinan tidak menjadikannya instrumen PKKM. Rubrik penskoran/panduan teknis dan perubahan sesudah 2024 belum diverifikasi; tidak dipetakan menjadi kewajiban satu unggahan dokumen per butir.

### 8. PKKM — belum memperoleh instrumen resmi terbaca

[Hasil pencarian JDIH Kemenag](https://jdih.kemenag.go.id/regulation?title=penilaian%20kinerja%20kepala%20madrasah) memberikan HTTP 200 dan teks **“Dokumen hukum tidak ditemukan”**. Ini hanya hasil satu kueri judul; bukan bukti bahwa PKKM atau dasar hukumnya tidak ada. URL pencarian percobaan awal yang tidak mengikuti formulir memberi 404; keduanya tercatat.

SHA-256 respons HTML hasil kueri: 0b6e66f557ed0d6eddfc1980a9825b052320b677a0ee97c7622ab88cd96ceee8; 48.578 byte; selesai 2026-12-07T08:52:34.736Z. Hash ini **bukan hash PDF PKKM**.

Nomor, tanggal, komponen, bobot, periode serta butir instrumen PKKM tidak diisi karena belum ada dokumen resmi terbaca. Secara ruang lingkup, PKKM berfokus pada kinerja kepala madrasah, berbeda dari akreditasi mutu/kelayakan institusi. Tidak menukar instrumen atau skor keduanya.

## Penggunaan aman untuk Ruang Guru

1. Gunakan lokasi pasal/lampiran yang sudah dibaca, bukan ringkasan hasil pencarian sebagai kewajiban hukum.
2. Bedakan regulasi, pedoman implementasi, instrumen akreditasi dan kebijakan/editorial lokal.
3. Format adaptif boleh menyesuaikan konteks; jangan mengiklankan seluruh kolom platform sebagai format nasional universal wajib.
4. KBC tidak otomatis mengganti CP atau membuktikan penggantian nama seluruh program lama.
5. Sebelum penggunaan normatif final, klarifikasi tahun KBC pada penerbit, periksa pembaruan/status hukum, baca lampiran relevan lengkap dan peroleh instrumen PKKM resmi.

## Validasi artefak

Registry berisi 8 entri (7 PDF dan 1 pencarian resmi) serta 15 rekaman percobaan jaringan. Nilai hash/ukuran/waktu diambil dari log unduhan sesi ini; bukan direka dari laporan lama. Validasi aktual lulus: struktur seluruh entri lengkap, delapan hash SHA-256 dan ukuran cocok dengan byte temp, tujuh penanda PDF sesuai, nomor final KBC tetap kosong. Pemeriksaan whitespace Git lulus; status akhir hanya menambahkan dua keluaran subtugas di samping satu berkas untracked yang sudah ada sebelum riset. Tidak ada perubahan berkas aplikasi terlacak, staging atau commit.
