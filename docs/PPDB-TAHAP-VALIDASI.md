# PPDB: validasi formulir dan ringkasan antrean

## Pengembangan lokal

- Isian dibersihkan dari spasi tepi sebelum dikirim; panjang nama, alamat dan asal sekolah diperiksa kembali.
- Tanggal lahir harus valid, tidak sebelum 2000, dan tidak melewati hari ini di perangkat. Aturan server tetap menjadi otoritas.
- Telepon harus 8–15 digit dengan tanda + opsional; persetujuan wajib.
- Payload simpan hanya memuat field yang diizinkan, tanpa pemilik, status, atau nomor pendaftaran dari input tambahan.
- Pencarian nama/nomor dapat digabung dengan filter status.
- Ringkasan tujuh status menghitung hanya maksimal 100 data terbaru yang dimuat dan diizinkan RLS; bukan statistik total madrasah.
- Filter dan ringkasan dibersihkan saat keluar; tidak ada penyimpanan data pribadi di browser.

Implementasi: [helper data](../portal/ppdb-data.js), [aplikasi](../portal/app.js), [pengujian](../tests/ppdb-data.test.mjs).

## Infrastruktur terverifikasi, 6 Desember 2026

Profil CLI MIM berhasil mengakses proyek mim-redisari (tlouagpcnbqatvliwhwb) dalam SiBUMDes (kwvtdopejvrweqexgbhj). Pemeriksaan branch Supabase hanya menemukan main, berstatus default dan menggunakan referensi proyek yang sama. Tidak ditemukan branch backend uji terpisah.

Tidak ada migrasi, pembuatan branch berbayar, deployment, push Git, atau perubahan database dalam tahap ini. Portal tetap memakai konfigurasi staging kosong dan menolak backend website utama. Aktivasi backend memerlukan proyek atau branch uji terpisah yang disetujui, pemasangan migrasi setelah review, serta uji Auth/RLS dengan data sintetis. Integrasi GitHub yang berhasil tidak menggantikan langkah-langkah ini.

## Preview dan keterbatasan

Preview lokal: http://127.0.0.1:8787/portal/ . Filter, ringkasan, dan formulir aktif tersedia setelah login backend uji; tetap tersembunyi pada preview tanpa backend agar tidak menampilkan pendaftar atau keberhasilan simpan palsu. Tidak ada pengujian browser visual atau alur backend end-to-end yang diklaim pada tahap ini.
