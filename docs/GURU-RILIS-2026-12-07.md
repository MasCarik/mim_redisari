# Finalisasi Ruang Guru — 7 Desember 2026

## Scope dan status sebelum publikasi Git

Rilis aditif mencakup [halaman Guru](../portal/guru/index.html), lima modul/aset pendukung dalam direktori yang sama, tooling/tes Guru, dua migrasi Guru yang sudah diterapkan, registry dan dokumentasi Guru. Satu-satunya perubahan berkas existing adalah kartu Administrasi Guru pada [portal layanan](../portal/index.html). Penggantian kartu diperiksa otomatis: seluruh byte di luar kartu tetap sama. Tidak ada perubahan BuKamad, Edu, PPDB, header, konfigurasi sumber, build tooling, Auth config atau fungsi Edge.

Pratinjau bundle lokal tersedia di http://127.0.0.1:8787/portal/guru/ melalui server existing tanpa restart. Target publikasi Git: https://mim-redisari.vercel.app/portal/guru/ . **Dokumen ini dibekukan sebelum commit/push: deployment produksi commit rilis belum terverifikasi pada titik pencatatan ini.** Hasil verifikasi setelah push disampaikan pada laporan akhir; bukan diasumsikan dari keberhasilan build.

## Bukti aktual

- Suite pemeriksaan package existing (pemeriksaan sintaks, seluruh unit/regresi dan build): exit 0, **109 tes PASS, 0 gagal/skip**. Log lokal [check](../.vercel/guru-release-check.log). Unit Guru termasuk **11 tes** (7 API dan 4 ekspor/model).
- Build melalui [tooling existing](../scripts/build.mjs:3) mempertahankan konfigurasi publik build sebelumnya dengan tiga variabel publik yang didukung. Nilai tidak dicetak. Konfigurasi hasil dibandingkan dengan konfigurasi sebelumnya: identik, **production-closed**, proyek MIM yang disetujui. Tanpa env tersebut build default dapat menjadi staging kosong; jangan menjalankan build rilis polos tanpa konfigurasi.
- [Mock Chromium](../scripts/guru-browser-test.mjs) diulang terhadap bundle preview pada **390×900 dan 1440×900**, keduanya PASS. Cakupan: profil/penugasan/empat jenis dokumen, versi/history/snapshot, ZIP/XML Word, cetak/PDF, timeout 504 tanpa retry, nonmember, login terlambat/reset, workspace terlambat/logout, reload, storage nol, tanpa pageerror/overflow. Auth/RPC pada uji ini **mock**, bukan bukti login produksi.
- Pemeriksaan sintaks seluruh modul Guru dan skrip/tes Guru PASS. Diff whitespace PASS.
- Bukti backend nyata terdahulu dibaca ulang dari log lokal, bukan dijalankan ulang/dipresentasikan sebagai run finalisasi: **SQL PostgreSQL 105 assertion PASS**, **HTTP 31 termasuk cleanup PASS**, **HTTP + Chromium aktual 57 termasuk cleanup PASS**, di dalamnya **26 assertion browser** pada dua viewport. Lihat [kontrak dan hasil backend](GURU-BACKEND-2026-12-07.md:75). Harness browser nyata menyajikan source lokal, bukan bundle produksi.
- Audit backend baca-saja diulang pada finalisasi: **7 entri ledger**, **7 tabel Guru RLS aktif**, members/profiles/assignments/documents/versions/audit masing-masing **0**, registry **1**. Nol tersebut adalah data Guru, **bukan klaim seluruh pengguna Auth proyek nol**. Tidak dibuat akun/membership nyata atau fixture baru pada finalisasi.
- Kedua migrasi sudah applied sebelum publikasi Git dan tidak diedit: awal SHA-256 e4da2143115056e437eae5935a90ea45940aab92f6c625c7b1e8386cc869b4b1; koreksi konflik SHA-256 7fe3b6b0db4461b2b697243c1d2f2ae49376d49818e1893a6e57de23b0547e35. Tooling memeriksa seed registry cocok dengan sumber migrasi beku.
- Baseline metadata fungsi Edge baca-saja: **bu-kamad-ai versi 22, ACTIVE**, satu fungsi. Dibandingkan lagi setelah push bila API tersedia; metadata bukan pembuktian hash source fungsi remote.

## Audit keamanan terbatas

Audit source, SQL, fixture dan diff Guru tidak menemukan masalah keamanan mencolok yang memerlukan refactor besar. Ini bukan pentest menyeluruh. Token hanya di memori; generation guard mencegah respons terlambat mengembalikan data setelah reset. Narasi di-escape saat HTML atau memakai textContent; XML ekspor di-escape. Tautan sumber HTTPS tanpa referrer. RPC whitelist, owner-only membership confirmed, grants minimal, search path tetap, strict payload, snapshot server dan optimistic conflict PT409/HTTP409 dipertahankan. Helper penyimpanan tidak executable oleh klien. Fixture cleanup hanya identitas random-run persis; tidak ada operasi broad cleanup.

Risiko tersisa: teks bebas dapat memuat identitas/rahasia yang diketik manusia; detektor/redaksi bukan jaminan anonimisasi. Berkas unduhan tetap sensitif dan tidak dihapus logout. Pengelola database tetap trusted. Konflik/timeout meminta muat ulang dan perbandingan, bukan overwrite otomatis. Histori versi bukan backup; backup/retensi/restore dan penerimaan manual Microsoft Word/LibreOffice belum dibuktikan di sini.

## Registry dan batas regulasi

[Registry beku](../supabase/guru-references.json) memiliki **8 entri: 7 PDF resmi dan 1 pencarian resmi**, serta **15 percobaan jaringan**; SHA-256 byte registry 85d8abacb8b15e62f3206dff8f4ff7a685c318309538a66943a9e95bff48f023. [Laporan primer](GURU-SUMBER-2026-12-07.md) menyebut halaman yang benar-benar ditelaah dan membedakan OCR parsial, teks parsial, konflik identitas serta pencarian saja. Audit finalisasi memeriksa konsistensi artefak, **tidak mengulang unduhan atau pembacaan PDF primer**.

Tahun normatif KBC tetap tidak dipastikan karena konflik nama berkas dengan OCR; nomor final tetap kosong. Instrumen PKKM belum diperoleh/terverifikasi; BAN-PDM akreditasi bukan PKKM. Tidak mengklaim seluruh regulasi paling mutakhir, belum dicabut, tanda tangan tervalidasi, seluruh CP terpetakan, format nasional universal wajib, atau kepatuhan otomatis. Registry/migrasi applied tidak diedit untuk menghilangkan batas riset. Kalimat scope registry merupakan catatan tahap riset awal; registry kini sudah dipakai backend sebagai snapshot seperti dijelaskan pada laporan backend.

## Akses dan operasi

Halaman publik berisi shell login saja; data Guru privat. **Akses pengguna nyata belum diaktifkan**: login Auth tidak otomatis memberikan membership Guru. Tidak ada aktivasi mandiri, publish, approval, sharing, delete, presensi siswa atau roster/nilai individual. Provisioning nyata perlu persetujuan administratif terpisah melalui operator terpercaya. Penerimaan akun owner nyata dan pengiriman email tidak diuji pada rilis ini.

Panduan operasi tersedia pada [UI](GURU-UI-2026-12-07.md:33) dan [backend](GURU-BACKEND-2026-12-07.md:88). Pernyataan belum build/deploy/commit pada laporan tahap sebelumnya adalah status historis tahap tersebut; laporan finalisasi ini serta hasil akhir membedakan kelanjutannya.

## Pelacakan commit dan verifikasi produksi

Staging hanya allowlist Guru serta perubahan kartu portal; scratch untracked, artefak browser, log dan tooling verifikasi privat tidak disertakan. Audit wajib melalui [audit staged existing](../scripts/audit-staged.mjs) sebelum commit. Identitas Git/GCM existing tidak diubah. Push diizinkan hanya ke origin main; tidak ada deploy langsung atau bypass Git.

Verifikasi setelah push mengikuti pola [Edu](../scripts/edu-deployment-verify.mjs) dan [BuKamad](../scripts/bu-kamad-deploy-verify.mjs): SHA HEAD sama dengan remote main, Git status Vercel untuk SHA persis dengan bounded polling, hash SHA-256 **byte respons produksi versus berkas commit**, mode production-closed, PPDB registration disabled, katalog Edu kosong, RPC Guru anonim ditolak, jalur internal 404, serta metadata fungsi dibanding baseline. API Vercel HTTP403 berarti **tidak dapat mengattest READY langsung**, walaupun status Git sukses dan byte produksi cocok.

SHA final tidak dimasukkan ke dokumen yang menjadi bagian commit itu sendiri. Laporan akhir memuat SHA yang didorong serta hasil produksi atau blocker aktual. Bukti lokal pascapush akan berada pada [proof produksi privat](../.vercel/guru-release-production-proof.json); bukan aset deployment atau berkas commit. Tidak menganggap rencana verifikasi ini sebagai hasil yang sudah lulus.
