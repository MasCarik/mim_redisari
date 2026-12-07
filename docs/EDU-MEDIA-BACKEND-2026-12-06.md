# Backend media privat — 6 Desember 2026

## Cakupan

Cakupan backend: migrasi additive, tooling management tepercaya, dan tes. Integrasi frontend didokumentasikan [terpisah](EDU-MEDIA-2026-12-06.md). Finalisasi menyertakan commit selektif dan verifikasi deployment; tidak mengubah fungsi katalog publik, identitas/role pemilik, konfigurasi Auth, atau PPDB. Tidak melakukan publikasi, login owner, atau perubahan password owner.

- [Migrasi](../supabase/migrations/202612060004_edu_media.sql): media opsional SQL NULL, allowlist bertingkat, batas panjang/jumlah, referensi kartu, guard versi, snapshot versi berjalan, RPC author-own-draft dengan row lock, serta workspace memakai predicate akses lama.
- [Runner](../scripts/edu-media-db.mjs): rollback sintetis, penerapan ledger exact atomik, persist RPC kontekstual author, perbandingan equality idempoten dan pemeriksaan keselamatan.
- [Tes HTTP](../scripts/edu-media-auth-http-test.mjs): login password nyata akun sintetis author/author lain/reviewer/publisher/tanpa role, pengujian anon, tabel langsung, mutasi langsung, versi dan snapshot; pembersihan hanya UUID sintetis dari run tersebut.
- [Tes lokal](../tests/edu-media-backend.test.mjs).

## Reproduksi

Dari direktori proyek dengan profil management Windows MIM yang telah disetujui:

1. Jalankan Node dengan argumen `scripts/edu-media-db.mjs test` untuk membangun schema terisolasi, menguji tiga migrasi Edu bersama identitas sintetis dan melakukan rollback.
2. Argumen `scripts/edu-media-db.mjs apply` selalu menguji rollback terlebih dahulu, kemudian memeriksa ledger sebelumnya. Penerapan memakai advisory lock, ledger lock, transaksi tunggal dan menyimpan sumber SQL persis. Jika sumber persis sudah diterapkan, tidak ada penerapan ulang.
3. Argumen `scripts/edu-media-db.mjs persist` membaca input ignored lokal tanpa mencetak isinya. Enam UUID harus unik dan sudah ada. Semua baris dikunci dalam satu transaksi. Perubahan dilakukan melalui RPC dengan role authenticated dan claim author baris masing-masing. Equality media pada expectedVersion+1 adalah no-op; konflik membatalkan transaksi. Dua belas field payload lama, curriculum, catatan editorial, author dan state diperiksa tetap sama. Tidak ada insert item baru.
4. Argumen `scripts/edu-media-auth-http-test.mjs` menjalankan pengujian HTTP nyata. Jalankan setelah persist karena tes juga memeriksa isolasi enam media aktual. Fixture sintetis tidak dipublikasikan; role diberikan hanya ke identitas sintetis sementara dan seluruhnya dihapus saat cleanup.
5. Argumen `scripts/edu-media-db.mjs verify` memeriksa 0 publikasi dan PPDB tertutup. Jalankan seluruh tes lokal dengan npm test.

Perintah di atas adalah argumen untuk executable Node, bukan isi input privat. Bukti tanpa teks privat dicatat pada direktori ignored audit lokal: hasil rollback, hash migrasi, penerapan, ID/versi/snapshot/audit, dan hasil HTTP/cleanup. Jangan menambahkan direktori privat/audit ke Git.

## Hasil aktual

- Rollback SQL: **81 assertion**, schema dan lima identitas sintetis tidak tersisa.
- Migrasi diterapkan dengan ledger exact, hash SHA-256 `c97b08f3e705b4d6b354e79d79226cc68e8964f4c6df5f20dc120357c910f906`.
- Enam media tersimpan sebagai **draft**. Penyimpanan berulang mempertahankan versi dan tidak menambah snapshot/audit. Pada setiap versi baru terdapat tepat satu snapshot cocok dan satu audit save.

| ID | Versi akhir |
| --- | --- |
| 035f7679-9f4f-4c0c-ba77-4f2bf4f3b873 | 2 |
| 78e4ab7a-1a03-4311-b895-7d36450c6a44 | 2 |
| a0ff3a62-d015-40c7-b039-ec5f6475d654 | 3 |
| dc415dcc-6174-4c08-8b18-5548513b358f | 2 |
| eb031a37-3048-4368-a70a-d0868cb66e69 | 3 |
| ee0b9d19-fcbf-4ad9-8875-f0a7494acd83 | 3 |

- HTTP nyata: **125 assertion** sebelum cleanup; laporan audit terakhir mencatat **131 assertion termasuk cleanup**. Cleanup terverifikasi menghapus pengguna, role, item, snapshot dan audit sintetis.
- Katalog dan tabel item: **0 published**, registration_enabled **false**.

## Batasan HTTP konflik versi

Pada pengujian aktual, request konflik versi/stale, submitted, dan withdrawn menerima **HTTP 504** gateway, bukan respons SQLSTATE 40001. Tes tidak menyatakan kode HTTP konflik sukses: tes mencatat timeout dan memverifikasi database tidak berubah, kemudian memeriksa jumlah snapshot/audit akhir. Penolakan SQLSTATE 40001 dibuktikan terpisah melalui tes SQL rollback. Tidak melakukan retry save setelah timeout. Penyebab timeout gateway belum dipastikan; kemungkinan retry konflik pada lapisan API. Validasi dan penolakan akses lain menerima respons gagal normal.

SELECT tabel langsung untuk author pemilik tetap diperbolehkan sesuai RLS lama; anon dan akun lain tidak dapat membaca media draf aktual. Katalog publik tetap memiliki allowlist lama tanpa media. Role reviewer/publisher hanya memiliki akses workspace menurut predicate lama pada state yang sesuai, bukan akses draf privat author lain.
