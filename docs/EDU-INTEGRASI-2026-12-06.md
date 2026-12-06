# Integrasi akhir Edu Hub — 6 Desember 2026

## Review dan keputusan

Frontend dan backend direview bersama: payload exact 12 string, RPC publik allowlist empat field, workspace privat dengan peran Edu eksplisit, save menaikkan versi, transisi atomik memeriksa status/versi, reviewer berbeda penulis, publikasi hanya versi reviewed, withdrawal membatalkan approval. Tidak mengubah migrasi yang telah diterapkan atau memperluas skema reviewer publik tanpa review baru.

Detail menandai versi telah direview serta menjelaskan identitas reviewer tersimpan di audit privat; tidak menampilkan reviewer rekaan atau membocorkan email/UUID. [Operator](EDU-OPERATOR.md) menjelaskan pemilik sudah confirmed, ketiga peran eksplisit, gerbang identitas kedua, checklist pedagogis/izin dan pemulihan. [Pengukuran dan kelas masa depan](EDU-PENGUKURAN-DAN-RENCANA.md) memisahkan rencana dari hasil; tidak ada telemetry, bukti dampak rekaan, tabel kelas atau layanan murid baru.

Tidak ada materi resmi diterbitkan, password diubah, akun kedua/undangan dibuat atau peran admission legacy diubah. Tiga kerangka tetap draft privat, belum lengkap dan tanpa approval. PPDB tetap tertutup. Kontrak dan rincian penerapan: [frontend](EDU-FRONTEND-CONTRACT.md), [backend](EDU-BACKEND-2026-12-06.md).

## Bukti prapush yang selesai

- Pemeriksaan sintaks, **46 tes otomatis**, dan build lulus. Warning Node tentang deteksi ES module existing bukan kegagalan; tidak mengganti tipe modul global hanya untuk menyembunyikan warning.
- Browser mock Edu **1440/390** lulus: katalog/filter, detail teks literal, cetak/bagikan, error/offline, callback strip, Auth REST sintetis, save/transisi/logout. Fixture hanya di tooling tes, bukan hasil build.
- SQL terisolasi **66 assertions** lulus dan seluruh fixture di-rollback. Tidak mengulang apply/provision live.
- HTTP anonim live **11 assertions** lulus; katalog kosong, tabel privat, workspace/save/transisi/escalation ditolak.
- Verifikasi ledger exact-source cocok dengan migrasi 202612060002; SHA256 c237fd4937b4d3547e43be320876a9148c4a65298a62e024a5ef7a943ccc1a2b. Lima tabel RLS aktif; tiga item = tiga outline privat versi 1; nol published; tiga snapshot, tiga audit save dan tiga audit peran.
- Setelah build lokal tanpa konfigurasi untuk mock, build ulang melalui [helper produksi](../scripts/ppdb-production.mjs:22) dengan argumen build. Publishable key hanya dimuat runtime untuk konfigurasi publik.
- [Browser nyata](../scripts/edu-live-browser-test.mjs) **1440/390** lulus terhadap backend tlouagpcnbqatvliwhwb: RPC HTTP 200 array kosong, ID UUID tidak ditemukan, ID invalid ditolak, login aktif/noindex, tanpa bearer katalog, tanpa Auth/mutasi, tanpa storage/overflow/error JavaScript. Menggunakan preview port 8787 existing, bukan server kedua. Screenshot hanya dalam direktori ignored lokal.
- Smoke PPDB desktop/mobile produksi tertutup dan **24 kombinasi navigasi** (enam halaman × empat lebar) lulus terhadap build nyata.

## Batas bukti

Tidak mengklaim login browser pemilik atau HTTP authenticated nyata telah diuji: password tidak tersedia dan tidak diminta/direset. Workflow authenticated dibuktikan melalui SQL terisolasi serta browser Auth mock, bukan penggunaan editorial live. Tidak mengklaim kirim email/recovery/inbox sudah teruji, reviewer kedua sudah tersedia, izin materi nyata sudah ada, atau dampak belajar telah terukur.

## Prosedur commit/deployment

Stage path sumber relevan secara eksplisit; jangan memakai add seluruh workspace. Audit staged menggunakan [auditor](../scripts/audit-staged.mjs), cocokkan dependensi lockfile dan periksa diff. Root dokumen privat, environment, screenshot, cache/output dan kredensial tidak disertakan. Build hanya menerbitkan allowlist aset publik; SQL, tooling, tes dan dokumen tidak masuk output publik. Audit pola rahasia bersifat heuristik, bukan jaminan absolut.

Push branch main yang disetujui memicu Git auto deployment Vercel existing, tanpa deploy manual bila integrasi Git berhasil. Sesudah push: cocokkan SHA remote dengan HEAD, tunggu deployment production READY dengan metadata Git SHA exact, cocokkan alias produksi, HTTP halaman/header robots, konfigurasi backend nonkosong dan mode production-closed, bandingkan aset terbit dengan sumber setelah normalisasi CRLF, ulangi katalog anonim dan pengunci PPDB baca-saja. Jalankan browser nyata terhadap URL produksi. Hash commit, ID deployment, URL immutable dan hasil verifikasi pascapush dilaporkan dalam hasil akhir operasi, bukan diklaim selesai sebelumnya dalam dokumen ini.
