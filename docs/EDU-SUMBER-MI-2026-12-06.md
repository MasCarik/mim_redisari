# Koreksi sumber Edu Hub MI · 6 Desember 2026

## Perubahan dan batas

Hierarki sumber sekarang A: pedoman madrasah/KBC Kemenag; B: katalog dan buku MI Kemenag; C: SIBI/BUDI sebagai pendukung lintas kementerian. Asal resmi bukan pengesahan MI/KBC. KBC mengintegrasikan Panca Cinta, bukan mengganti mata pelajaran/CP; tidak diklaim sebagai penggantian nama resmi P5RA. KMA 450/2024 dibaca bersama perubahan KMA 1503/2025.

CP PAI/Bahasa Arab/ISMUBA dan KOM lokal belum diverifikasi. Tidak ada buku diunggah ulang atau klaim akses gratis sebagai lisensi terbuka. Dua judul BUDI tetap tersedia; tahun/edisinya belum terverifikasi.

## Sumber primer dan akses aktual

- KMA 1503/2025: https://jdih.kemenag.go.id/yzxkthpo/regulation/keputusan-menteri-agama-1503-2025_260409.pdf — HTTP 200 dan penanda PDF.
- Pedoman KBC: https://jdih.kemenag.go.id/yzxkthpo/regulation/keputusan-menteri-agama-512-2025_260608.pdf — HTTP 200, PDF 24 halaman. OCR halaman 1–2, 4–6 menunjukkan KMA 512 Tahun 2026, integrasi pendidikan nilai, dan cakupan MI. Halaman 3 terbaca penetapan 31 Maret 2026. Metadata tahun JDIH/nama berkas menyebut 2025; ketidaksesuaian ditampilkan, bukan disembunyikan. Bukan telaah seluruh lampiran atau verifikasi versi terbaru.
- Katalog MI: https://sikurma.kemenag.go.id/portal/Buku/data_buku?ref_katbook=a0ZJcGY0VnM3NGxQb21CVzJQRnlOQT09 — HTTP 200, katalog MI, bukan jaminan akses setiap buku.
- Bahasa Arab MI III: https://sikurma.kemenag.go.id/portal/Buku/detail/Q1ZmVjNhbHAwaGVVMnpNTXBGbE9kZz09 — HTTP 200; metadata Umi Kholila, KSKK/Pendis, 2020, konteks KMA 183/2019. Endpoint unduh memberi HTTP 200 dan penanda PDF, bukan login; transfer penuh sebelumnya timeout. Tidak dinyatakan unduh penuh/seluruh isi terverifikasi atau buku KBC terkini.
- SIBI, BUDI dan dua halaman judul pendukung: HTTP 200 dan judul halaman sesuai. Halaman/detail bukan bukti akses seluruh buku.

## Pengujian

- Pemeriksaan sintaks, 58 tes unit, build: lulus.
- Delapan tautan eksternal aktual: lulus pemeriksaan respons PDF atau metadata halaman; satu pemeriksaan tambahan penanda PDF buku MI lulus dengan batas transfer penuh di atas.
- Browser 390/768/1440: hierarki sumber, navigasi kategori/referensi, keyboard, tanpa overflow. Alur katalog dan editorial dalam runner sintetis menggunakan respons simulasi, bukan publikasi produksi.
- Smoke browser backend aktual: katalog kosong, detail aman, shell login dan konfigurasi produksi tertutup; tanpa login pemilik, penyimpanan atau mutasi.
- HTTP backend aktual anonim: 11 assertion lulus, akses tabel privat/workspace/save/transisi/eskalasi peran ditolak; tanpa membuat pengguna.
- Agregat baca-saja: 3 item draft v2, seluruhnya tanpa reviewer/reviewed version; 0 published; registration_enabled=false.

Tidak ada migrasi diterapkan, mutasi basis data, bypass gate, publikasi paket atau pembukaan PPDB. Draft berbantuan AI tetap memerlukan verifikasi penulis/lisensi/sumber dan telaah independen. Bukti deployment exact SHA diperiksa setelah push menggunakan verifier produksi, bukan disimpulkan dari build lokal.
