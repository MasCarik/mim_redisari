# Editor katalog privat Guru dan moderasi

> Status terkini: lihat [gate rilis 2026-12-09](GURU-AKTIVASI-2026-12-08.md). Pernyataan belum deploy/integrasi di bawah adalah riwayat implementasi. Backend v9 ACTIVE/JWT true; bukti frontend Git pascapush dicatat terpisah.

## Perubahan frontend

- Editor descriptor-driven pada [modul editor](../portal/guru/catalog-editor.js) mencakup 26 template, identitas arsip, field, tabel editable, penambahan/penghapusan baris, batas baris, fase turunan dan total hanya-baca. Tabel printOnly tetap kosong dan tidak menerima data individu.
- [Integrasi aplikasi](../portal/guru/app.js) mempertahankan empat format legacy, RPC simpan optimistic-version, blok konflik/hasil tidak pasti, pustaka, snapshot dan riwayat immutable. Katalog memiliki pratinjau hanya-baca tersendiri; tidak dipaksakan melalui exporter legacy.
- [API privat](../portal/guru/api.js) menambahkan permintaan moderasi dengan sesi/token closure yang sudah ada. Tidak ada token di localStorage/sessionStorage atau getter token. Reset/logout membatalkan permintaan moderasi aktif. Tidak ada retry inferensi otomatis.
- [Template publik](../portal/guru/template.html) tetap mengunduh template kosong, hanya ditambahkan tautan editor privat.

## Moderasi

Kontrak otoritatif tetap [dokumentasi backend](GURU-MODERATION-BACKEND.md). UI mengirim tepat template, identity pedagogis (kelas/fase/ID mapel/konteks), values, tables. Nama guru/madrasah, nomor, rombel, snapshot, pemilik dan computed/printOnly tidak disertakan. Guru wajib memeriksa narasi/konteks bebas data individu; deteksi PII backend bukan anonimisasi atau jaminan.

Persetujuan pihak ketiga Groq wajib untuk tiap request; dicabut setelah request dimulai. Batas payload tidak dipotong diam-diam: maksimal 12 baris/tabel, 2000 unit string/sel atau descriptor yang lebih kecil, 800 konteks, 24576 byte. Penolakan backend ditampilkan tanpa pesan internal upstream. Batas descriptor lebih kecil tetap diverifikasi backend.

Respons diperiksa terhadap target descriptor, validasi payload/total, flag verifikasi dan pasangan referensi registry workspace. Registry berbeda versi dapat menyebabkan fail closed; muat ulang workspace untuk memeriksa versi. Tidak mengambil sumber dari URL yang dibuat model. CP dan field berlabel manual tidak dapat diganti oleh AI; CP tabel juga ditolak. Input resmi tetap tanggung jawab manual guru, tanpa CP bawaan.

Setiap saran menampilkan lama/baru, alasan bersama, referensi bersama, pertanyaan serta peringatan. Backend tidak memiliki alasan/referensi per saran; UI tidak mengarangnya. Saran tabel adalah penggantian seluruh tabel; key kolom yang tidak disarankan menjadi kosong, lalu total dihitung ulang. Ini dijelaskan sebelum tombol terima. Terima hanya mengubah draf dirty dan membuang semua saran lainnya; minta moderasi baru untuk revisi berikutnya. Tolak tidak mengubah draf. Tidak ada autosave.

Revision guard + AbortController membuang hasil saat input, konteks/mapel, penugasan, navigasi/template, riwayat, pembatalan atau logout. Event listener editor dilepas saat dispose. Form simpan dibuat inert selama roundtrip agar hasil server tidak menimpa edit baru.

## Readiness penyimpanan

Kandidat SQL katalog dibaca sebagai sumber saja, tidak dieksekusi atau diubah. Tidak tersedia RPC capability publik pada kandidat: kontrak internal dicabut dari authenticated. Karena itu UI tidak mengklaim migrasi terpasang dari katalog lokal dan tidak menebak capability berdasarkan ada/tidaknya dokumen.

Simpan tetap menggunakan RPC dokumen lama dengan payload katalog. HTTP 400/validation menampilkan bahwa server menolak dan dukungan katalog mungkin belum tersedia. Sukses baru diumumkan setelah workspace server memuat ID hasil, payload persis sama secara rekursif (urutan key JSON tidak penting), dan snapshot template memiliki format guru-catalog-v1, ID dan versi yang sama. Jika pembacaan ulang tidak mengonfirmasi, penyimpanan diblokir sampai muat ulang/bandingkan. HTTP 409/504/jaringan tetap memakai blok existing; tidak ada retry simpan. Riwayat katalog dirender dari payload.identity versi arsip, bukan profil baru.

## Antarmuka subtask exporter

- Payload katalog: kind, title, template_id, template_version, identity, values, tables. Descriptor dan fungsi validasi/perhitungan tetap berasal dari [katalog](../portal/guru/catalog.js), tanpa perubahan di subtask ini.
- Row dokumen: id/version/assignment_id/payload/snapshot. Arsip wajib memakai payload.identity dan snapshot.template/references milik versi itu. Jangan membentuk ulang identity dari profil terkini.
- Modul editor mengembalikan dispose() serta getDocument(): clone row + payload lokal + assignment_id. Pemanggil perlu meneruskan status unsaved/history secara eksplisit.
- catalogPreview(row,target) merupakan cabang sementara di aplikasi untuk katalog; ganti/hubungkan cabang ini ke exporter katalog selanjutnya, bukan memodifikasi format legacy secara implisit.
- isCatalog(payload) adalah discriminator; catalogSnapshotSupported(row) memeriksa format snapshot terkonfirmasi. applySuggestion(payload,change) mengembalikan salinan tervalidasi; tidak menyimpan.
- Tindak lanjut ekspor telah menghubungkan Word bertabel, Excel OOXML dan Cetak/Simpan PDF browser melalui callback pratinjau aplikasi. Draf diberi label belum disimpan; arsip memakai identitas payload dan snapshot versi terpilih. Lihat [audit ekspor dan aktivasi](GURU-EXPORT-INTEGRATION.md) untuk berkas, 477 test lokal, regresi browser dan blocker. API Word legacy tetap kompatibel; hanya redaksi credential diperluas.

## Pengujian lokal

- Node test runner: 312/312 test seluruh proyek lulus, termasuk enam test editor baru pada [unit test](../tests/guru-editor.test.mjs).
- [Chromium mock editor](../scripts/guru-editor-browser-test.mjs): lulus 390/1440 px, semua 26 descriptor, field/identitas/tabel, consent, proyeksi aman, review terima/tolak dirty-only, stale edit/logout, server menolak, konfirmasi snapshot gagal memblokir, riwayat hanya-baca dan tidak overflow.
- Browser legacy existing: lulus 390/1440 px, CRUD/versi/riwayat/snapshot, ZIP/XML Word, print, 504, nonmember, logout/reload dan overflow.
- Build lokal berhasil; tidak ada deployment. Warning Node tentang module type existing tidak menghalangi test.

## Blocker / belum diverifikasi live

Status penerapan migrasi katalog, deploy endpoint moderasi, membership RPC dan konfigurasi Groq live belum diverifikasi; tidak ada akses database/provider live dalam pekerjaan ini. Deployment harus menyertakan dependensi katalog yang saat ini sudah ada sebagai berkas untracked. Aktivasi dan uji akun riil dilakukan terpisah dengan izin operasional. Tidak ada commit, push, deployment atau perubahan database/backend/migrasi/katalog/BuKamad/PPDB/Edu.
