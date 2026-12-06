# Edu Hub — bukti backend produksi, 6 Desember 2026

## Lingkup dan hasil aktual

Backend aditif diterapkan pada proyek tlouagpcnbqatvliwhwb, organisasi kwvtdopejvrweqexgbhj; status proyek diperiksa ACTIVE_HEALTHY. Tidak membuat proyek/layanan berbayar. Tidak mengubah frontend, PPDB, peran legacy, password, undangan, konfigurasi Auth, Site URL atau allowlist callback. Tidak ada commit, push, atau deployment frontend oleh pekerjaan backend ini. Perubahan frontend yang sudah ada pada working tree bukan hasil pekerjaan backend ini.

Sumber kontrak: [kontrak frontend](EDU-FRONTEND-CONTRACT.md), [validasi dan pilihan UI](../edu/core.js:1), [ruang kerja UI](../portal/edu/workspace.js:1). Payload memiliki tepat **12** kunci, bukan 13.

## Berkas backend

- [Migrasi aditif](../supabase/migrations/202612060002_edu_hub.sql): lima tabel privat/RLS, delapan fungsi, policy baca, arsip immutable, audit, RPC, pencabutan default grants, notifikasi reload schema. Tidak memuat seed atau identitas pemilik.
- [Helper database](../scripts/edu-db.mjs): memakai Windows Credential Manager existing melalui helper PPDB, memeriksa identitas proyek, hanya menampilkan label galat terkendali/SQLSTATE; tidak mencetak respons API mentah, token atau SQL.
- [Uji PostgreSQL terisolasi](../scripts/edu-rls-test.mjs): skema acak dengan referensi skema migrasi diganti, identitas sintetis, role legacy sintetis hanya pada skema uji, dan pembatalan seluruh transaksi. Tidak memutasi tabel PPDB.
- [Penerapan/provision/verifikasi](../scripts/edu-production.mjs): subperintah apply, provision, verify. Apply wajib menjalankan ulang tes SQL, mencocokkan hash, lalu memasukkan migrasi dan ledger atomik. Provision hanya exact confirmed owner. Outline hanya terdapat pada tooling backend; bukan aset publik.
- [Uji HTTP anonim](../scripts/edu-http-test.mjs): publishable key dibaca dari Management API ke memori saja; tidak membuat akun Auth.
- [Tes baseline SQL](../tests/edu-backend.test.mjs): lima tes otomatis kontrak, RLS, grants, pinned search path, pemisahan legacy, immutability dan pengaman penerapan. Tercakup oleh rangkaian tes existing.

Jalankan skrip dengan Node dari root workspace; subperintah verify aman untuk inspeksi keadaan. Jangan mengulang apply pada ledger yang sudah diterapkan. Provision bersifat idempoten untuk initial roles/judul outline, tetapi bukan alat reset konten. Jangan menjalankannya kembali setelah pekerjaan editorial dimulai tanpa review.

## Bukti urutan penerapan

1. Audit ulang sebelum apply: tepat dua ledger existing, tidak ada tabel Edu; exact email pemilik terikat UUID yang disetujui dan confirmed.
2. Uji PostgreSQL terisolasi lulus **66 assertions**. Percobaan awal menemukan sintaks ekspresi batas panjang dan diperbaiki sebelum apply. Fixture tidak tersisa.
3. Seluruh **46 tes lokal** lulus, termasuk lima tes baseline backend dan sepuluh tes frontend Edu. Satu false positive tes statis pada komentar larangan password sudah diperbaiki sebelum apply.
4. Subperintah apply mengulang **66 assertions** sebelum penerapan, memeriksa hash sumber, lalu menerapkan migrasi dan ledger dalam satu transaksi dengan advisory lock. Notifikasi reload schema disertakan.
5. Pembacaan pascapenerapan awal lewat flag read-only Management API menolak pemanggilan fungsi katalog (HTTP 400). Tidak mengulang migrasi: ledger/tabel diperiksa terpisah; query SELECT yang sama berhasil lewat endpoint database biasa. Tool verifikasi kini memakai jalur itu untuk agregat keadaan, tetap tanpa mutasi.
6. Sumber dalam satu elemen statements ledger dibandingkan byte-for-byte dengan berkas lokal, bukan sekadar nama/versi. SHA256 sumber diterapkan: c237fd4937b4d3547e43be320876a9148c4a65298a62e024a5ef7a943ccc1a2b.
7. Provision memeriksa ulang exact email/UUID/confirmed/aktif sebelum transaksi serta di dalam transaksi, memberi tiga peran eksplisit dan tiga outline privat.
8. Uji HTTP anonim live lulus **11 assertions** sesudah provisioning; tidak membuat akun, sesi, atau publikasi sintetis live.
9. Pemeriksaan akhir mengulang **46 tes lokal**, semuanya lulus; build dengan konfigurasi produksi tertutup existing berhasil tanpa deployment. Pemeriksaan hasil build membuktikan direktori tooling/migrasi/tes/dokumen, judul outline dan UUID pemilik tidak masuk aset publik Edu. Verifikasi database ulang tetap 3 draft privat dan 0 published; pengunci PPDB dibaca saja dan tetap false. Node memberi warning deteksi modul JavaScript existing, bukan kegagalan tes; konfigurasi frontend tidak diubah untuk meniadakan warning tersebut.

Ledger akhir: 202612050001 ppdb_staging, 202612060001 ppdb_closed_production, **202612060002 edu_hub**. Ledger mencegah replay migrasi lewat Git automation; jangan mengedit sumber migrasi yang sudah diterapkan. Perubahan berikutnya membutuhkan migrasi baru.

## Identitas dan data privat akhir

Pemilik: jrjoehero@gmail.com, UUID 3add700a-cd52-462c-a257-90d5c8b5d863. Confirmed diaudit sebelumnya pada 05:42Z dan diverifikasi ulang dalam pekerjaan ini. Peran eksplisit: penulis, reviewer, penerbit, sesuai nama exact pada [kontrak peran](EDU-FRONTEND-CONTRACT.md:26). Tidak ada peran tambahan editor dan tidak ada pewarisan admin/operator legacy.

Keadaan terverifikasi setelah provisioning:

| Ukuran | Nilai |
| --- | ---: |
| Materi | 3 |
| Outline privat milik pemilik, draft versi 1, tanpa persetujuan | 3 |
| Materi published/katalog | 0 |
| Snapshot versi | 3 |
| Audit simpan | 3 |
| Audit pemberian peran | 3 |
| Tabel Edu dengan RLS aktif | 5 |

Outline mencakup literasi-numerasi, akhlak, pembelajaran aktif. Kelas 1 dan jenis sumber ajar adalah pilihan awal draft, bukan klaim kesesuaian pedagogis yang telah direview. Kolom naratif, nama penulis dan lisensi sengaja kosong; belum dapat diajukan. Tidak ada atribusi rekaan, bukti izin rekaan, klaim dampak atau materi sekolah yang diklaim terbukti. Payload outline tidak disalin ke aset statis atau hasil build.

## Otorisasi dan alur

- Semua pemeriksaan peran membaca tabel peran Edu exact dan mensyaratkan akun Auth email-confirmed, tidak deleted, tidak banned. Metadata user/admin legacy tidak memberi akses.
- Anonim hanya boleh memanggil [RPC katalog](../supabase/migrations/202612060002_edu_hub.sql:116), dengan allowlist empat field pada kontrak. Tidak punya privilege membaca tabel apa pun atau menjalankan mutasi/helper privat.
- Penulis hanya membaca materi milik sendiri selama masih memiliki peran penulis. Reviewer tidak membaca draft/withdrawn penulis lain; role reviewer eksplisit memberi antrean submitted/approved/published, tanpa mekanisme assignment per-item pada versi ini.
- Penerbit-only tidak membaca draft atau submitted. Penerbit boleh membaca approved/published untuk keputusan penerbitan/penarikan. Peran reviewer tambahan harus diberikan eksplisit jika diperlukan.
- Role audit, audit mutasi dan arsip versi tidak bisa dibaca browser, termasuk reviewer/penerbit. Inspeksi menggunakan tooling database terpercaya. Tidak ada policy browser untuk tabel tersebut.
- Simpan baru dimulai versi 1; hanya save menaikkan versi. Edit hanya pemilik pada draft/withdrawn, selalu membersihkan reviewer/persetujuan. Snapshot setiap save tidak dapat diperbarui/dihapus melalui trigger; audit juga immutable. Tidak tersedia endpoint delete.
- Transisi mengunci baris, memeriksa versi/status/peran, dan UPDATE menyertakan versi serta status sumber yang sama. Submit/approve/publish mengulang validasi lengkap. Transisi tidak menaikkan versi.
- Review harus oleh identitas berbeda dari penulis. Penerbitan hanya untuk versi yang tepat sudah direview; pemberian semua peran ke satu orang tidak membolehkan self-review. Penarikan membatalkan persetujuan dan langsung menghilangkan item dari katalog; penerbitan ulang membutuhkan review ulang.
- Catatan maksimal 1000 karakter; penarikan memerlukan alasan bermakna minimal 5 karakter. Payload flat tepat 12 string, batas judul 180/lainnya 10000, enum exact, karakter kontrol terlarang. Tab/newline/carriage return boleh untuk narasi. NUL ditolak parser PostgreSQL dan DEL juga ditolak backend.

Role provisioning dan pencatatannya hanya lewat jalur terpercaya yang direview. Browser tidak dapat menambah/mengubah role. Untuk pemberian/pencabutan peran mendatang, operator wajib memakai transaksi terpercaya yang juga mencatat role audit; skrip ini hanya mengimplementasikan pemberian awal yang disetujui, bukan UI administrasi peran umum.

## Cakupan uji dan batas bukti

Uji SQL meliputi isolasi penulis/unrelated, role legacy sintetis dan metadata admin tidak diwariskan, role escalation/direct write ditolak, akun unconfirmed ditolak, anon tidak dapat membaca draft/mutasi, reviewer dan publisher-only tidak melihat draft, stale save/transisi, payload invalid/missing/extra/type/enum/length/control/incomplete, no self-review, status replay ditolak, unreviewed publish ditolak, alur penuh submit-review-publish-withdraw-edit-review, pembatalan approval saat withdrawal/save, allowlist katalog, isi/count audit, snapshot asli dan immutability. Seluruh publikasi sintetis hanya dalam transaksi skema terisolasi dan dibatalkan.

HTTP live membuktikan katalog 200 dengan array kosong, seluruh lima tabel 401/403, serta workspace/save/transition dan role escalation ditolak untuk anonim. Tidak mengklaim telah menguji login Auth browser pemilik atau workflow HTTP authenticated nyata. Tidak meminta, menetapkan atau menyimpan password pemilik. Tidak mengirim undangan/email. Callback tambahan tidak diperlukan karena login Edu memakai password existing dan tidak mengirim tautan email.

**Gerbang editorial:** draft milik pemilik memerlukan reviewer kedua yang berbeda identitas. Sebaliknya, agar pemilik menjalankan peran reviewer, diperlukan penulis kedua beridentitas berbeda dengan peran penulis eksplisit. Keduanya belum diprovision; perlu persetujuan identitas confirmed tersendiri. Jangan memindahkan author_id atau memakai akun palsu untuk meloloskan pemisahan tugas.

Validasi mekanis bukan bukti pedagogis/kepemilikan/hak penggunaan. Reviewer manusia tetap wajib memeriksa tujuan, langkah, asesmen, adaptasi, atribusi dan bukti izin sebelum publikasi nyata. Saat ini tidak ada izin atau materi yang sudah lolos review dan tidak ada publikasi nyata.

## Operasional dan pemulihan

Tidak menghapus tabel/ledger untuk rollback frontend. Bila terjadi salah publikasi, penerbit menarik item lewat transisi resmi dengan alasan; katalog segera tidak mengembalikannya dan persetujuan dibatalkan. Bila RPC/peran perlu diubah, buat migrasi baru setelah audit dan uji terisolasi. Tidak mengembalikan seluruh konfigurasi Auth bersama dari snapshot. Snapshot/audit sengaja tidak memiliki endpoint penghapusan; kebutuhan retensi berikutnya memerlukan prosedur administratif terpisah yang direview.
