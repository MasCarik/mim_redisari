# Backend Ruang Guru — 7 Desember 2026

## Lingkup dan status

Backend aditif khusus proyek MIM `tlouagpcnbqatvliwhwb`, organisasi `kwvtdopejvrweqexgbhj`. Tidak mengubah UI, BuKamad, Edu, konfigurasi Auth, atau hak akses legacy. Tidak melakukan commit/push. Tidak memberikan membership kepada pengguna nyata.

Migrasi: [202612070001_guru.sql](../supabase/migrations/202612070001_guru.sql). Telah diterapkan bersama ledger dalam satu transaksi, setelah pengujian SQL PostgreSQL nyata lulus 105 assertion. Saat penerapan awal ledger bertambah dari 5 menjadi 6 entri; koreksi di bawah menambah entri ketujuh. Hash SHA-256 migrasi: e4da2143115056e437eae5935a90ea45940aab92f6c625c7b1e8386cc869b4b1.

## Audit akses aktual

Audit memakai tooling yang disetujui: [edu-db.mjs](../scripts/edu-db.mjs) dan [ppdb-audit.mjs](../scripts/ppdb-audit.mjs). Kredensial dibaca dari profil Windows MIM, tanpa override environment dan tanpa mencetak token. Identitas organisasi dan status ACTIVE_HEALTHY diperiksa sebelum operasi.

Information schema grants menghasilkan array kosong pada sesi audit; hasil itu **bukan** bukti tidak ada grants. ACL aktual diperiksa melalui katalog PostgreSQL. Tabel legacy memiliki kombinasi hak baca/mutasi dan hak tambahan seperti truncate/trigger; tidak diubah oleh pekerjaan ini. Backend Guru secara eksplisit mencabut seluruh hak bawaan dari PUBLIC, anon, authenticated, dan service_role, lalu hanya memberikan baca ber-RLS kepada authenticated. Tidak ada hak insert/update/delete/truncate langsung bagi klien. Seluruh 7 tabel Guru mengaktifkan RLS.

Seluruh fungsi memiliki search path tetap pg_catalog, public, dengan referensi tabel qualified. RPC publik merupakan security definer. Helper penyimpanan/validasi/trigger tidak executable oleh klien; helper konfirmasi/member diberikan hanya untuk evaluasi kebijakan. Pemilik database tetap merupakan trusted operator yang dapat melakukan provisioning/maintenance; RLS bukan batas keamanan terhadap administrator database.

## Model akses

Membership khusus Guru terdiri dari identitas Auth dan flag active. Email harus confirmed; akun deleted/banned ditolak. Metadata pengguna, role admin, accessmanager, role Edu dan role PPDB tidak memberi akses Guru. Tidak ada read-all accessmanager dan tidak ada RPC untuk self-enrollment/provisioning.

Provisioning nyata hanya boleh oleh operator database terpercaya setelah persetujuan terpisah, pemeriksaan identitas Auth confirmed, dan pencatatan keputusan administratif. Implementasi ini sengaja tidak menyediakan perintah CLI pemberian membership nyata. Menonaktifkan membership langsung menutup workspace, penyimpanan dan history pada request berikutnya. Penyimpanan mengunci row membership selama transaksi agar tidak balapan dengan revocation.

Baca profil, penugasan, dokumen, versi dan audit dibatasi owner aktif. Membership hanya terlihat oleh pemilik confirmed. Registry boleh dibaca member aktif karena merupakan sumber bersama, bukan data pribadi guru. Mutasi resource hanya melalui RPC. Arsip versi, audit dan registry menolak update/delete melalui trigger immutable, termasuk oleh operasi SQL normal administrator. Maintenance fixture sementara menggunakan lock dan penonaktifan trigger secara transaction-local, hanya untuk owner sintetis persis, kemudian mengaktifkannya kembali sebelum commit.

## Kontrak REST

Gunakan POST ke endpoint RPC Supabase proyek MIM dengan publishable key dan bearer access token Auth milik pengguna. Semua parameter bernama harus dikirim; body workspace kosong. Tidak ada parameter owner atau snapshot dari klien.

- [guru_workspace()](../supabase/migrations/202612070001_guru.sql): mengembalikan objek member, profiles, assignments, documents, references. Akun confirmed tanpa membership aktif mendapatkan member false, tiga array kosong, references objek kosong. Anonymous/unconfirmed ditolak. Member aktif memperoleh row milik sendiri; references berisi version, sha256, payload.
- [guru_save_profile(p_id,p_version,p_payload)](../supabase/migrations/202612070001_guru.sql): UUID, integer, JSON object → UUID.
- [guru_save_assignment(p_id,p_version,p_payload)](../supabase/migrations/202612070001_guru.sql): UUID, integer, JSON object → UUID.
- [guru_save_document(p_id,p_version,p_assignment,p_payload)](../supabase/migrations/202612070001_guru.sql): UUID, integer, UUID assignment, JSON object → UUID.
- [guru_history(p_id)](../supabase/migrations/202612070001_guru.sql): UUID dokumen → array versi urut naik, setiap elemen tepat memuat version, payload, snapshot, created_at. Cross-owner/ID tidak tersedia ditolak dengan label akses generik.

Untuk resource baru, kirim ID null dan versi 0; server membuat UUID serta versi 1. Untuk perubahan, kirim ID yang dikembalikan sebelumnya dan versi terakhir hasil workspace. Simpan ulang meningkatkan versi satu per satu dengan row lock dan optimistic version check. Versi basi kini menghasilkan SQLSTATE PT409 / HTTP 409 dengan pesan GURU_CONFLICT melalui [migrasi korektif aditif](../supabase/migrations/202612070002_guru_conflict.sql:3). SQLSTATE 40001 pada migrasi awal adalah serialization failure yang dapat memicu retry transaksi REST; kode bisnis tidak boleh menggunakannya. Blocker 504 versi basi sudah terselesaikan pada pengujian backend nyata. Muat ulang workspace dan lakukan resolusi konflik, jangan menimpa diam-diam. Parameter versi null/negatif juga ditolak. Save profil/assignment menggunakan helper resource generik yang sama, dengan audit pada setiap penyimpanan sukses. History hanya untuk dokumen; profil dan assignment terkini memiliki version locking dan dibekukan dalam snapshot setiap versi dokumen.

Row documents memuat id, owner_id, assignment_id, version, payload, snapshot, status, created_at, updated_at. Status selalu draft; tidak tersedia publish, submit, review, sharing atau delete. Versi dan audit dibuat dalam transaksi penyimpanan yang sama.

## Payload dan batas ukuran

Setiap payload wajib memiliki **semua** key yang disebut di bawah; unknown/missing key ditolak. Semua value string, termasuk profile_id. Array, object, boolean, angka dan null ditolak. String kosong diizinkan kecuali kind/title dokumen. Profile_id harus string UUID valid dan menunjuk profil milik sendiri. Assignment dokumen wajib milik sendiri; server memastikan profil assignment juga milik sendiri. Kepemilikan juga dilindungi composite foreign key.

Profil: name, number, school. Name/school maksimal 200 karakter; number 64.

Penugasan: profile_id, year, semester, grade, subject, group, label. Profile_id 36; year/semester/grade 32; subject/group/label 200. Field pedagogis ini string adaptif, bukan enum kurikulum resmi.

Dokumen: kind, title, date, objectives, steps, assessment, actual, findings, followup, reflection, cp, kbc. Kind hanya perencanaan, jurnal, asesmen, refleksi. Title wajib tidak blank dan maksimal 200 karakter. Kind/date maksimal 32; field naratif maksimal 8.000 karakter per field. Total representasi JSONB payload maksimal 65.536 byte. Karakter kontrol selain tab/newline/carriage return ditolak. Date belum divalidasi sebagai kalender; blank diizinkan sesuai kontrak.

Tidak ada field siswa individual, daftar siswa, nilai per nama, identitas/NISN, atau tabel siswa. Unknown key untuk data tersebut ditolak. **Teks bebas tetap dapat diisi identitas oleh manusia**; validator skema tidak dapat menjamin anonimisasi isi. Pengguna wajib memasukkan catatan agregat tanpa nama/identitas siswa. Field profil name/number adalah identitas guru, bukan siswa. Escape semua teks saat kelak dirender; backend ini tidak membuat UI.

## Snapshot dan sumber beku

Snapshot dokumen memiliki tepat empat properti utama: profile, assignment, template, references. Profil dan assignment berisi row server lengkap beserta ID, versi, payload dan waktu. Template ditentukan server: version 1, kind dokumen, status draft, format guru-document-v1. Ini template adaptif, bukan klaim format wajib pemerintah.

Registry asal: [guru-references.json](../supabase/guru-references.json). Seluruh registry riset (termasuk limits, verification levels, network attempts dan konflik identitas sumber) dibekukan sebagai seed SQL versi 1. SHA-256 byte asal: 85d8abacb8b15e62f3206dff8f4ff7a685c318309538a66943a9e95bff48f023. Registry bukan payload unggahan klien dan tidak di-fetch browser untuk membentuk snapshot. Setiap versi dokumen menyimpan salinan version/hash/payload registry server saat save. Update profil/penugasan atau penambahan registry baru tidak mengubah snapshot lama.

Perubahan registry mendatang memerlukan migrasi terpercaya baru dengan versi baru; jangan mengedit ledger atau migrasi yang sudah diterapkan. Tool penerapan saat ini sengaja memeriksa kecocokan berkas registry dengan seed serta sumber migrasi dengan ledger. Konflik tahun sumber KBC dan ketidakpastian instrumen PKKM tetap dipertahankan; snapshot bukan pengesahan kepatuhan, kebenaran CP atau status regulasi paling mutakhir.

## Login frontend dan status akses

Frontend mempunyai login REST sendiri, bukan bergantung sesi Edu/BuKamad. POST password grant ke Auth, simpan access/refresh token hanya dalam memori; tidak menulis local/session storage, URL, log, atau berkas. Kirim bearer token saat memanggil RPC; logout harus menghapus state memori dan memanggil Auth logout. Reload halaman memerlukan login kembali kecuali nanti ada desain sesi aman yang disetujui terpisah. Publishable key bukan kredensial membership. Service role/management token tidak boleh dikirim ke frontend.

Map kode konflik, akses dan validasi menjadi pesan pengguna yang terkendali. Jangan menampilkan SQL, stack trace, detail/hint database, response body mentah, token atau password. Skrip yang disediakan hanya mencetak tahap/label aman dan hitungan; bukan error server mentah. UI login telah tersedia; pengujian Chromium sintetis terhadap Auth/RPC nyata lulus sebagaimana bukti di bawah. Login owner nyata tetap tidak diuji.

## Operasional dan pengujian

Tooling: [guru-db.mjs](../scripts/guru-db.mjs), [guru-rls-test.mjs](../scripts/guru-rls-test.mjs), [guru-auth-http-test.mjs](../scripts/guru-auth-http-test.mjs).

Jalankan Node dengan path skrip SQL test untuk menjalankan 105 assertion dalam schema terisolasi, enam identitas sintetis dan transaksi rollback. Cakupan: dua member, tanpa role, revoked, anonymous, unconfirmed, metadata palsu/legacy accessmanager fixture, owner-only read, cross-profile/assignment/document/history, konflik seluruh resource, strict payload, empat kind, larangan mutasi/truncate, immutable audit/versi/registry dan snapshot lama versus registry versi baru. Pemeriksaan pascates memastikan schema dan seluruh identitas Auth fixture tidak tertinggal.

Jalankan tooling database dengan argumen apply untuk mengulang tes, memeriksa hash, mengecek ledger sebelumnya persis, mengambil advisory lock dan lock ledger, lalu menerapkan SQL + satu ledger entry atomik. Jika entry identik sudah ada, tidak menerapkan ulang. Argumen audit mencetak metadata ACL/policy readiness serta hitungan tabel saja, bukan data pengguna.

HTTP test membuat tiga identitas Auth sintetis random-run: dua member sementara dan satu tanpa membership. Menguji login password nyata, save profil/assignment/dokumen, fresh login/reopen, versi dua, stale conflict, history, isolasi lintas owner, owner injection dan revocation. Password/token hanya di memori. Cleanup memverifikasi kombinasi UUID dan email run persis, menghapus hanya resource/arsip/membership fixture tersebut dan menghapus Auth user melalui admin API. Tidak membersihkan wildcard atau data pengguna nyata. Jika cleanup gagal, skrip keluar nonzero dengan marker run untuk investigasi terpercaya.

## Hasil eksekusi aktual setelah koreksi

- Migrasi awal tidak diedit: SHA-256 e4da2143115056e437eae5935a90ea45940aab92f6c625c7b1e8386cc869b4b1.
- Migrasi baru [202612070002_guru_conflict.sql](../supabase/migrations/202612070002_guru_conflict.sql:3) diterapkan bersama ledger atomik; SHA-256 7fe3b6b0db4461b2b697243c1d2f2ae49376d49818e1893a6e57de23b0547e35. Ledger kini 7 entri. Signature, owner, ACL, security-definer dan search path fungsi dipastikan tidak berubah dalam transaksi.
- SQL nyata sesudah koreksi: **105 assertion PASS**, termasuk konflik PT409 untuk profil/penugasan/dokumen. Schema terisolasi dan enam identitas Auth rollback, pemeriksaan sisa fixture nol.
- HTTP-only nyata: **27 assertion fungsional + 4 cleanup = 31 PASS**, exit 0. Profil/penugasan/dokumen stale menerima HTTP 409, PT409, pesan GURU_CONFLICT dalam 103/91/54 ms. Workspace memastikan versi tidak berubah; history dokumen tetap dua versi.
- HTTP + browser nyata: **53 assertion fungsional + 4 cleanup = 57 PASS**, exit 0; termasuk **26 assertion browser** pada 390×900 dan 1440×900 (13 per viewport). Konflik REST pada run ini 51/45/44 ms. Chrome melalui Playwright 1.57.0, login password Auth asli, save UI aktual, reload/login ulang/reopen, concurrent save eksternal, stale UI HTTP409 tanpa retry, blok simpan, isian lokal terjaga, reload versi server, history immutable, logout, storage nol, tanpa pageerror/overflow.
- Browser memakai [harness live](../scripts/guru-live-browser-test.mjs) melalui opsi --browser pada [fixture HTTP](../scripts/guru-auth-http-test.mjs). Hanya aset lokal serta konfigurasi publik disajikan harness; remote Auth/RPC tidak di-mock/intercept. Service/management key tidak masuk browser. Tanpa screenshot/trace/penyimpanan password/token. Server existing 8787 digunakan; bukan deploy atau validasi bundle deployment.
- Unit Guru terarah: **11 tes PASS** (7 API + 4 ekspor/model), termasuk HTTP409/PT409 tanpa retry/detail privat dan fallback 504. Suite seluruh proyek dan mock browser lama tidak dijalankan ulang pada koreksi ini.
- Audit akhir: members/profiles/assignments/documents/versions/audit masing-masing **0**, registry **1**, ledger **7**. Cleanup exact random-run mencakup Auth, membership dan seluruh resource fixture; tidak ada membership nyata diberikan. Tujuh tabel tetap RLS aktif; helper tetap tidak executable oleh klien.
- Diagnosis: penggunaan 40001 untuk konflik bisnis adalah kandidat penyebab retry PostgREST yang konsisten dengan bukti lama 504; konfigurasi retry internal server tidak diinspeksi langsung. Koreksi PT409 terbukti menghilangkan timeout pada request stale aktual, bukan klaim konfigurasi server telah diubah. P0001 tidak dipilih karena tidak menjamin HTTP409.
- Guard tooling sempat menolak penerapan sebelum sukses (proyeksi ledger dan delimiter SQL yang bertabrakan dengan isi migrasi). Diperbaiki tanpa mengubah migrasi applied; hanya transaksi sukses yang menambah ledger.

### Operasional

Backend konflik siap berdasarkan fixture nyata; **akses pengguna nyata tetap belum diaktifkan**. Login/acceptance owner nyata memerlukan persetujuan provisioning terpisah. Frontend pemetaan HTTP409/PT409 sudah diperbaiki dan diuji dari source lokal, belum build/deploy ulang. Timeout jaringan/504 tetap diperlakukan sebagai hasil simpan tidak pasti, bukan alasan retry otomatis. Tidak ada perubahan BuKamad/Edu/PPDB, Auth config, commit atau push.

Jalankan Node pada [tooling Guru](../scripts/guru-db.mjs) dengan argumen conflict untuk tes SQL + apply koreksi guarded/idempotent, atau audit untuk metadata. Jalankan [tes HTTP](../scripts/guru-auth-http-test.mjs) biasa untuk HTTP-only; tambahkan --browser bila Playwright/Chrome dan preview lokal 8787 tersedia. Fixture selalu di-cleanup melalui finally, termasuk bila browser gagal. Log lokal aman tersedia di [.vercel/guru-conflict-apply.log](../.vercel/guru-conflict-apply.log), [HTTP](../.vercel/guru-conflict-http.log), [browser](../.vercel/guru-conflict-browser.log), [unit](../.vercel/guru-conflict-unit.log), dan [audit akhir](../.vercel/guru-conflict-final-audit.log); artefak lokal bukan berkas deployment.
