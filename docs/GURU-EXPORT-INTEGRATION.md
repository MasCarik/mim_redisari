# Ekspor terstruktur Guru — audit integrasi lokal, 8 Desember 2026

> Status terkini: lihat [gate rilis 2026-12-09](GURU-AKTIVASI-2026-12-08.md). Pernyataan belum deploy/integrasi di bawah adalah riwayat implementasi. Backend v9 ACTIVE/JWT true; bukti frontend Git pascapush dicatat terpisah.

## Implementasi

- [Modul ekspor terstruktur](../portal/guru/structured-export.js) menyediakan satu proyeksi allowlist untuk pratinjau, Word dengan tabel OOXML nyata, dan workbook Excel OOXML nyata. Memakai helper ZIP store/CRC/XML yang sudah ada; tanpa dependensi baru.
- [Aplikasi privat](../portal/guru/app.js) menghubungkan toolbar Word, Excel dan **Cetak dokumen / Simpan PDF (browser)** untuk draf, versi tersimpan dan riwayat terpilih. PDF bukan berkas unduhan palsu: tombol membuka cetak browser; pengguna memilih printer atau Save as PDF.
- [Editor katalog](../portal/guru/catalog-editor.js) meneruskan payload lokal tervalidasi ke callback pratinjau; pengambilan dokumen juga mengkloning snapshot, tidak mengekspos referensi mutable row asal.
- [Gaya cetak](../portal/guru/guru.css) hanya mencetak dokumen terpilih, bukan form, consent, saran AI atau navigasi; tabel mempunyai header berulang, wrapping dan lebar terikat. Tabel lebar tetap scroll lokal pada layar kecil.
- [Exporter legacy](../portal/guru/exporter.js) mempertahankan antarmuka dan format Word lama. Redaksi ditambah untuk bentuk API key dan credential query/header. Empat format legacy mendapatkan Excel dari baris allowlist yang sama; tidak dikonversi menjadi katalog.

## Sumber ekspor dan batas keamanan

Pratinjau menangkap salinan row dan opsi pada saat dibuka; tombol unduh memakai salinan tersebut. Edit berikutnya membuang pratinjau lama. Tidak ada autosave akibat ekspor. Draf secara eksplisit berlabel BELUM DISIMPAN dan bukan snapshot server. Untuk katalog, identitas selalu berasal dari identity payload versi yang dipilih; tidak direkonstruksi dari profil terbaru. Versi tersimpan/riwayat menggunakan descriptor dan registry referensi dari snapshot versi itu. Draf memakai descriptor lokal dan registry workspace terkini, dengan label draf yang sesuai.

Payload katalog harus lolos validator versi lokal, termasuk total terhitung dan batas baris descriptor. Snapshot katalog harus mempunyai format, ID, versi serta layout key/kolom/printOnly/baris kosong yang didukung; layout tidak didukung memblokir ekspor, bukan fallback diam-diam. Dukungan arsip lintas versi descriptor masa depan belum disediakan.

Tabel cetak saja tetap menyimpan array kosong. Ekspor membuat tepat 30 baris kosong sesuai descriptor untuk absensi, nilai dan kontak; data individu tidak ditambahkan ke payload. Total sudah dihitung editor dan diverifikasi ulang, bukan formula Excel. Semua sel Excel, termasuk angka, total dan teks berawalan =, +, -, @, ditulis sebagai inline string literal; tidak ada formula, macro, external link atau hyperlink relationship. Excel ini tidak menghitung ulang total bila pengguna mengedit salinan offline.

Hanya label dan nilai manusia yang diizinkan masuk proyeksi; ID row/pemilik/penugasan, audit, hash internal, token sesi dan konfigurasi tidak diserialisasi. Redaksi bentuk UUID/email/token/API key merupakan pertahanan tambahan, bukan jaminan mendeteksi semua rahasia arbitrer atau menyamarkan seluruh PII bebas. Guru tetap wajib memeriksa isi sebelum ekspor. Nomor identitas guru yang memang diisi dalam field manusia tetap merupakan isi dokumen, bukan ID internal.

## Audit kontrak frontend/backend

- Endpoint privat, JWT sesi, empat properti request moderasi, mapel ID dan fase, subset editable, larangan computed/printOnly, registry ID/lokator dan flag verifikasi konsisten dengan [kontrak backend](GURU-MODERATION-BACKEND.md).
- Simpan tetap RPC dokumen yang sama; kandidat [migrasi katalog](../supabase/migrations/202612070003_guru_catalog.sql) menyimpan descriptor lengkap dengan format katalog dan referensi server, sesuai proyeksi arsip. Hanya dibaca, tidak dijalankan/diubah.
- Frontend tetap fail closed ketika konfirmasi payload/snapshot setelah simpan gagal. Tidak menyimpulkan migrasi terpasang dari katalog lokal.
- Blocker integrasi yang diperbaiki dalam scope ini: pratinjau katalog sebelumnya tidak meneruskan opsi unsaved/history dan tidak menyediakan toolbar/baris cetak kosong; kini callback aplikasi memakai proyeksi ekspor bersama. Tidak ada perubahan kontrak server atau database.
- Pesan error moderasi selain validation/auth/access masih memakai pesan jaringan generik; tidak membocorkan upstream, tetapi belum membedakan rate limit/provider unavailable untuk pengguna.

## Bukti pengujian lokal

- Full Node suite: **477/477 lulus**, nol gagal/skipped. [Unit ekspor terstruktur](../tests/guru-structured-export.test.mjs) mencakup 156 kombinasi (26 template × kelas 1–6), credential redaction, snapshot descriptor/reference parity dan non-mutation, formula literal/escaping, batas baris/total/snapshot fail closed, serta empat legacy Excel. Suite ini memakai ulang helper ZIP test legacy sehingga empat test legacy ikut terdaftar ulang; total bukan klaim 477 skenario unik.
- ZIP local headers, CRC32, central directory dan jumlah/offset entry diverifikasi; XML escaped; jumlah sel Excel sama dengan jumlah literal strings; baris kosong dan tabel terstruktur diperiksa.
- [Regresi Chromium editor](../scripts/guru-editor-browser-test.mjs): lulus **390 dan 1440 px**. Pada masing-masing viewport parser XML browser memeriksa 312 paket (26 × 6 × Word/Excel). Toolbar unduhan nyata diperiksa untuk draf, simpan dan riwayat, plus tiga template print-only dengan 30 baris kosong. CRC dan seluruh XML part diperiksa, print callback serta PDF Chromium valid diuji. Consent, penerimaan/penolakan, stale response/logout, penolakan server, blok snapshot, history hanya-baca dan overflow tetap lulus.
- [Regresi Chromium legacy](../scripts/guru-browser-test.mjs): lulus **390 dan 1440 px**, CRUD/versi/arsip, snapshot lama, Word ZIP/XML, print/PDF, konflik 504, nonmember, logout/reload dan overflow.
- Build lokal berhasil; pemeriksaan whitespace diff berhasil. Warning module-type/eksperimental Node existing tidak menggagalkan test. Log provider unavailable pada unit suite berasal dari simulasi kegagalan provider, bukan pemanggilan provider live.
- Tidak dilakukan validasi visual/interoperabilitas di aplikasi desktop Microsoft Word/Excel/LibreOffice atau interaksi dialog cetak OS secara manual. Browser memakai callback cetak mock dan engine PDF Chromium.

## Aktivasi terpisah — belum live / bukan production ready

1. Fungsi moderasi **belum di-deploy**. Aktivasi memerlukan packaging seluruh dependensi runtime termasuk katalog yang diimpor validator, registry, handler dan validator; gateway JWT verification tetap aktif. Konfigurasi server memerlukan SUPABASE_URL, SUPABASE_ANON_KEY dan GROQ_API_KEY, tanpa service-role key/browser secret. Model mengikuti backend yang didokumentasikan.
2. Status penerapan migrasi katalog **tidak diketahui**. Operator perlu memverifikasi migrasi/kontrak RPC di lingkungan yang benar dan otorisasi membership aktif, lalu menguji simpan/readback/history akun riil. Tidak ada database/migrasi yang diubah atau dijalankan dalam pekerjaan ini.
3. CP tetap **input manual dari sumber yang diperiksa, bukan korpus resmi**. Tidak ada CP bawaan atau jaminan sumber/regulasi terkini; ringkasan registry parsial. Telaah guru, persetujuan pihak ketiga tiap request, kebijakan retensi dan pemeriksaan sumber tetap wajib.
4. CORS origin, pengemasan impor lintas folder fungsi, JWT/membership RPC, secret dan inferensi provider live belum diuji. Rate limit per-isolate bukan kuota biaya terdistribusi; perlindungan gateway/biaya diperlukan sebelum aktivasi produksi.
5. Berkas katalog/editor/backend/test/dokumentasi untracked sudah ada sebelum permintaan ini dan dipertahankan. Itu dependensi pekerjaan ini, bukan berkas yang boleh dibersihkan atau diabaikan saat packaging/review. Tidak ada commit, push atau deploy.

Template publik kosong dan BuKamad tidak diubah. Jalur publik tidak mengunduh isi draf privat. Hasil di atas hanya bukti implementasi dan regresi lokal/mock, bukan bukti kesiapan produksi atau layanan aktif.
