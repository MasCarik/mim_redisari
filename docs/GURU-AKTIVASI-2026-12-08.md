# Aktivasi Guru — rilis Git 2026-12-09

## Gate frontend final (menggantikan status historis di bawah)

- Regresi sesudah perbaikan schema backend: **483 pass, 0 fail**, syntax/check/build berhasil dengan public config aktual produksi, mode production-closed. Config sumber dan environment Vercel tidak diubah.
- Chromium **MOCK**, bukan backend live: editor katalog 26 descriptor dan legacy masing-masing lulus pada 390/1440; consent, projection, dirty-only, stale/logout, snapshot/history, ekspor ZIP/XML dan responsive. Desktop Office tidak diuji.
- Metadata backend diperiksa ulang: guru-moderation **9 ACTIVE/JWT true**, bu-kamad-ai **22 ACTIVE/JWT true**. Tidak ada redeploy fungsi, migrasi ulang atau inferensi provider tambahan dalam rilis Git ini.
- Bukti live diagnosis final sebelumnya: ringkas 200 (6 field), modul ajar 200 (5 field + tabel), validasi final ketat; anon/badJWT401, nonmember/inactive403, origin403, extra input400, fixtures0. Bukti ini bukan browser end-to-end produksi.
- Bukti DB subtask sebelumnya: ledger8, migrasi katalog identik sudah terpasang; SQL1205+105 serta HTTP/storage67 lulus. Tidak diklaim sebagai run DB baru.
- Paritas diperiksa: transport provider nullable/token referensi dinormalisasi server menjadi enam properti publik, subset string dan pasangan ID/lokator. Editor menerima kontrak tersebut, memverifikasi registry workspace, melarang CP manual diganti, dan hanya menawarkan penerimaan lokal eksplisit tanpa autosave.
- Paket rilis mencakup katalog, editor/export, migrasi unchanged, fungsi/schema, tests/tools dan dokumentasi lewat allowlist Git eksplisit. Sumber fungsi dan registry ikut input build Vercel untuk tes, tetapi tidak disalin ke aset publik oleh allowlist build.
- [Verifikasi pascapush read-only](../scripts/guru-release-verify.mjs) memeriksa status GitHub Vercel SHA tepat, hash byte aset terhadap Git, config identik build produksi tertutup, internal paths404, anon401 dan metadata fungsi tetap. SHA/status/hash aktual disimpan privat dalam direktori bukti yang diabaikan Git dan dilaporkan pada hasil akhir; direct API Vercel READY tidak diklaim. Dokumen commit tidak menyertakan hash dirinya sendiri.
- Saat dokumen disiapkan, audit staging/commit/push dan verifikasi pascapush masih gate berikutnya, bukan klaim sudah sukses. Scratch unrelated tidak diikutkan; tidak ada force push, direct deployment atau Cloudflare.

Bagian berikut mempertahankan riwayat diagnosis dan percobaan sebelumnya; pernyataan frontend belum dirilis dan kegagalan versi lama bukan status akhir rilis Git.

## Pembaruan diagnosis/deploy 2026-12-09 (status terkini)

Backend moderasi telah lolos inferensi sintetis authorized untuk modul ajar bertabel dan RPP ringkas. Frontend tetap **belum di-commit/push/deploy** dalam subtask ini. Bagian di bawah pembaruan ini merupakan riwayat operasi awal, bukan status fungsi terkini.

### Penyebab yang dibuktikan

Enam kandidat diperiksa: bentuk JSON/key, referensi di luar allowlist, deteksi PII, tipe/rentang sel, truncation, dan envelope provider. Reproduksi versi diagnostik 4 selesai normal: finish stop, 1489 completion token, 4511 byte. Validator menunjuk path `$.tableSuggestions.activities[0].minutes`, kode text_type. Jadi setidaknya reproduksi ini gagal karena sel durasi bukan string, bukan truncation/PII. Descriptor menyebut tipe number untuk validasi isi, tetapi kontrak transport seluruh sel wajib string; JSON object mode tidak memaksakannya. Tiga kegagalan historis tidak mempunyai metadata rinci dan tidak dapat diatribusikan semuanya secara retrospektif.

Setelah schema string diterapkan, kegagalan tambahan teramati pada path `$.references`, kode reference_allowlist (stop, 1347 completion token, 2531 byte). Enum ID dan locator terpisah masih memungkinkan pasangan yang tidak sah/duplikat; tidak ada isi provider mentah yang dibaca atau disimpan. Token pasangan exact dan pemeriksaan duplikat menyelesaikan jalur ini pada uji berikutnya. PII regex tidak diubah.

### Perbaikan sumber

- [`validation.js`](../supabase/functions/guru-moderation/validation.js): schema provider JSON strict berbasis descriptor, semua sel non-null string; key required nullable untuk slot saran opsional; objek closed. Hanya null di slot descriptor dikenal dihilangkan, bukan coercion angka/string bebas. Template tanpa tabel editable memakai null transport yang menjadi objek kosong final. Referensi memakai enum token pasangan ID/locator server dan mapping exact, kemudian allowlist pasangan serta duplikat tetap diperiksa validator akhir. Batas panjang/rentang/baris, computed/readOnly/printOnly, PII, dan empat flag keselamatan tetap diberlakukan.
- [`handler.js`](../supabase/functions/guru-moderation/handler.js): memakai structured response schema dan decoder terkontrol, lalu validasi akhir sebelum respons; diagnostik hanya stage, finish allowlisted, jumlah token/byte, kode/path server dan status/kategori provider. Respons publik tetap generik. Auth, RPC membership, origin, rate limit, deadline, dan tanpa auto-save/retry tidak berubah.
- [`index.ts`](../supabase/functions/guru-moderation/index.ts): menghubungkan logger metadata aman. Tidak mencatat prompt, draf, raw response, token atau kredensial. Prompt memperjelas string numerik, null tanpa penghapusan draf, CP manual dan token referensi.
- [`guru-moderation-schema.test.mjs`](../tests/guru-moderation-schema.test.mjs): fixture sintetis reproduksi number-versus-string, semua 26 schema, null terbatas, token referensi, template tanpa tabel, dan kasus negatif. [`guru-moderation.test.mjs`](../tests/guru-moderation.test.mjs) menyesuaikan ekspektasi schema provider.
- [`guru-moderation-live-test.mjs`](../scripts/guru-moderation-live-test.mjs): inactive guard sebelum inferensi, dua template, output final tervalidasi/nonkosong, dan jeda 65 detik antar-inferensi untuk menghindari rate limit provider; exact-ID cleanup tetap wajib.

### Deployment dan bukti uji

Hanya fungsi guru-moderation di proyek MIM tlouagpcnbqatvliwhwb / organisasi kwvtdopejvrweqexgbhj yang di-deploy melalui [`skrip guarded existing`](../scripts/guru-moderation-deploy.mjs) dengan [`profil MIM`](../supabase/profiles/mim.json). Status final diverifikasi ulang: **versi 9, ACTIVE, verify_jwt=true**. BuKamad tetap versi 22 ACTIVE/JWT true. Tidak ada migrasi, konfigurasi auth/DB luas, perubahan PPDB atau deployment frontend.

Riwayat: v4 instrumentasi; v5-v6 schema awal ditolak HTTP 400 kategori schema; v7 schema diterima namun referensi final ditolak; v8 modul ajar sukses namun schema objek tabel kosong ringkas ditolak; v9 memakai null untuk tabel yang tidak tersedia. Percobaan ringkas pertama v9 mendapat HTTP 429 kategori rate_limit, bukan invalid_model_output; run final dengan jeda berhasil. Detail spesifik pembatas schema provider tidak dipublikasikan sebagai kesimpulan di luar bukti status/kategori tersebut.

Hasil run final:

| Pemeriksaan | Hasil |
| --- | --- |
| Anonymous / JWT rusak | 401 / 401 |
| Authenticated nonmember / inactive member | 403 / 403 |
| Origin asing / extra key input | 403 / 400 |
| Groq openai/gpt-oss-120b, modul-ajar | HTTP 200, 5 field dan 1 tabel saran, validator final lulus |
| Groq model sama, rpp-ringkas | HTTP 200, 6 field dan 0 tabel saran, validator final lulus |
| CORS dan no-store, tanpa auto-save | Lulus pada kedua hasil |
| Unit moderasi termasuk regresi | 20 pass, 0 fail |
| Suite Guru + lesson templates lokal | 385 pass, 0 fail (termasuk 20 moderasi) |
| Syntax sumber handler/validator | Lulus |

SQL existing 1205/105 dan storage 67 tidak diulang karena tidak ada perubahan DB/storage. Uji live di sini hanya sintetis dua template, bukan jaminan kualitas seluruh 26 template atau pembuktian kesiapan beban; kuota provider dan rate limit per-isolate tetap batas operasional.

### Cleanup dan serah-terima release

Setiap run live menghapus tepat tiga akun sintetis dan membership berdasarkan exact-ID serta email guard, termasuk run gagal. Run final: fixtureLeftovers=0, membershipUnchanged=true; counts members=1, profiles/assignments/documents/versions/audit=0, registries=1, ledger=8. Tidak ada dokumen atau saran disimpan, data nyata tidak disentuh. Tidak ada file raw log/provider baru persisten.

HEAD tetap 144fe8a6430c3f31c3122f922b0c19c44985f8ed, index Git kosong, tidak ada commit/push. Perubahan subtask untuk rilis: tiga sumber fungsi di atas, dua file test moderasi, skrip live test, dan laporan aktivasi ini. Skrip deploy, katalog/frontend/ekspor/migrasi/dokumen untracked serta enam modified tracked dari pekerjaan sebelumnya tetap memerlukan audit/staging pada tugas release berikutnya. Scratch tidak disentuh. Frontend produksi tidak berubah oleh subtask ini.

---

## Riwayat aktivasi awal 2026-12-08

## Keputusan rilis

Tidak ada commit baru, staging Git, push, atau deployment frontend. Main lokal/origin tetap `144fe8a6430c3f31c3122f922b0c19c44985f8ed`. Jangan menganggap editor/moderasi/ekspor baru sudah tersedia di produksi.

Blocker terkonfirmasi: tiga panggilan moderasi sintetis authorized menghasilkan HTTP 502 `invalid_model_output`. Penyebab rinci output provider tidak diketahui; respons mentah/prompt/token tidak dicatat. Validator tidak dilonggarkan. Percobaan `reasoning_effort: low` tidak menyelesaikan masalah dan sudah dikembalikan. Tidak ada retry otomatis dalam endpoint.

## Backend aktual

- Proyek MIM `tlouagpcnbqatvliwhwb`, organisasi `kwvtdopejvrweqexgbhj`, diverifikasi memakai profil MIM terisolasi.
- Secret Groq sudah ada, hanya keberadaannya diperiksa; nilai tidak dibaca/dicetak.
- Hanya `guru-moderation` di-deploy melalui CLI Supabase 2.76.15, profil `supabase/profiles/mim.json`, API bundler. Import katalog lintas folder dan registry berhasil dikemas (request mencapai validasi input dan jalur output model, bukan boot/import failure).
- Status terakhir: versi **3**, **ACTIVE**, **verify_jwt=true**. Versi 1 sumber awal, versi 2 percobaan reasoning low, versi 3 kembali persis konfigurasi sumber awal.
- Model `openai/gpt-oss-120b`, temperature 0.2, output budget 4000. Origin produksi dan dua localhost 8787 sesuai handler. Auth user + RPC membership tetap wajib. Endpoint tidak menulis dokumen.
- BuKamad tetap versi 22 ACTIVE/JWT true; Edu/PPDB dan backup Cloudflare tidak di-deploy/diubah.
- Batas biaya/rate limit masih per-isolate, bukan kuota terdistribusi. Aktivasi fungsi ini belum membuktikan kesiapan produksi moderasi.

## Database

Migrasi `202612070003_guru_catalog` **sudah terpasang sebelum operasi**, ledger/statements identik sumber lokal. SHA-256 SQL `b7c1e3f4da67f518298966850dd63c8b177606c756af66fa8aea6f1fd62d6101`. Skrip guarded apply hanya memverifikasi cabang already-present; tidak menerapkan ulang atau mengedit migrasi. Ledger tetap 8.

Uji PostgreSQL existing Guru 105 assertion dan katalog 1205 assertion lulus dengan rollback, 26 template × 6 kelas, snapshot/ACL/owner isolation. Uji HTTP nyata katalog: 62 assertion inti, 67 termasuk cleanup, enam katalog dan empat legacy; save, revision, konflik 409, immutable history, snapshot injection, print-only privacy, nonmember dan owner isolation lulus.

Semua fixture HTTP memakai akun sintetis sementara dan penghapusan exact-ID + email guard. Cleanup katalog memanfaatkan tooling existing dengan transaksi/lock serta trigger immutable hanya selama exact-ID delete; trigger dipulihkan dalam transaksi. Tiga run moderasi masing-masing membuat tiga akun, lalu menghapus membership exact-ID dan akun Auth exact-ID. Setelah setiap run: fixtureLeftovers=0, membership asli tidak berubah. Hitungan akhir: members 1; profiles/assignments/documents/versions/audit 0; registries 1.

## Uji moderasi nyata

Pada ketiga run: anonim 401, JWT rusak 401, authenticated nonmember 403, origin asing 403, key payload tambahan 400. Authorized synthetic Groq: 502 invalid_model_output, bukan sukses. Uji inactive membership setelah Groq belum tercapai karena fail-fast; jangan diklaim lulus. Tidak ada data guru/siswa nyata dalam prompt dan tidak ada saran yang disimpan/diterapkan otomatis.

## Regresi lokal/mock

- Full suite 477 pass, 0 fail; check/build berhasil. Diulang dengan environment build production-closed dan public config dari produksi, tanpa mengubah config sumber atau environment Vercel.
- Chromium editor MOCK 390/1440 lulus: 26 descriptor, consent, projection, dirty-only acceptance, stale/logout, save/snapshot fail-closed, history, ekspor/XML dan responsive.
- Chromium legacy MOCK 390/1440 lulus: CRUD/version/history/snapshot/ZIP/XML/print/504/nonmember/logout/reload/overflow.
- Ini bukan sukses inferensi Groq live atau uji desktop Office. Warning module-type existing nonfatal.

## Produksi frontend lama terverifikasi

URL https://mim-redisari.vercel.app . Status GitHub Vercel untuk SHA lama tepat adalah success, description Deployment has completed. Direct Vercel API READY tidak diattestasi. Tidak ada rilis baru untuk dipoll.

Byte SHA-256 produksi cocok persis Git SHA lama untuk:

| Aset | SHA-256 |
| --- | --- |
| portal/guru/app.js | 49ae3c338119cb94d87b310e93ff27a0bef10f7744fdae6e397e3f0e623df1af |
| portal/guru/api.js | baaac2e41d89f1d6517f4d6d7ea2a290f7be8b28db13d653a0ecc91d55071404 |
| portal/guru/exporter.js | d02fec8a3e7da9bfd71db7062cf3dffb1d14b6c89a3d2c9c635d3ecfed72271c |
| portal/guru/template.html | 32d490c0a3950f8df0b3de7deaa0cb2e0877af265f36ca7ebb5a0332af7098cb |

Config produksi hash `2e3fae4392bf851e586598662edeef121d21065755542941fa791dda66799d04`, environment production-closed dan proyek MIM benar. Anonymous Edu catalog tetap kosong. Endpoint moderasi anonim kembali diuji 401 setelah versi 3.

Path dokumen backend Guru, skrip deploy Guru, entrypoint fungsi, profil MIM dan `.env` semuanya HTTP 404 di frontend. Bukti JSON dan log disimpan privat dalam `.vercel`, tidak di-stage.

## Workspace dan batas penyelesaian

Enam modified tracked awal tetap ada. Semua dependensi untracked katalog/editor/backend/test/docs dipertahankan. Ditambahkan dua skrip deploy/live test Guru dan laporan ini. Berkas scratch `'license'`, `0`, `[f.key`, `release`, `dialog.accept())` tidak disentuh. Tidak ada `git add`, tidak ada staged audit/commit karena release gate gagal; source audit lengkap untuk publikasi belum diselesaikan. Langkah commit/push sengaja dihentikan, bukan berhasil.

Dokumen implementasi sebelumnya menjelaskan status sebelum operasi; laporan ini menjadi status aktivasi aktual. Frontend baru tetap belum live, sementara fungsi privat terpasang tetapi jalur sukses model belum terverifikasi.
