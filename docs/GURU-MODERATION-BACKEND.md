# Backend privat moderasi Guru

> Status terkini: lihat [gate rilis 2026-12-09](GURU-AKTIVASI-2026-12-08.md). Pernyataan belum deploy/integrasi di bawah adalah riwayat implementasi. Backend v9 ACTIVE/JWT true; bukti frontend Git pascapush dicatat terpisah.

Implementasi terisolasi di [entrypoint](../supabase/functions/guru-moderation/index.ts), [handler](../supabase/functions/guru-moderation/handler.js), [validator murni](../supabase/functions/guru-moderation/validation.js), dan [konfigurasi Deno](../supabase/functions/guru-moderation/deno.json). Tidak ada integrasi UI, penyimpanan atau penerapan saran otomatis.

## Kontrak

POST ke endpoint fungsi moderasi Guru dengan JWT pengguna Supabase pada header Authorization (Bearer) dan Content-Type application/json. Gateway JWT verification harus tetap aktif. CORS hanya origin produksi yang sudah dipakai proyek dan localhost/127.0.0.1 port 8787; klien non-browser tanpa Origin tetap wajib autentikasi.

Isi JSON tepat empat properti:

- template: objek id dan version; server memilih descriptor dari [katalog yang sudah ada](../portal/guru/catalog.js), bukan descriptor bebas dari klien.
- identity: tepat grade (string 1–6), phase yang sesuai kelas, subject berupa ID mapel katalog yang berlaku untuk kelas tersebut, context (maksimal 800 karakter). Tidak ada nama guru, madrasah, rombel, ID pemilik, profil atau snapshot.
- values: subset key field descriptor; string saja.
- tables: subset key tabel editable; maksimal 12 baris per tabel, setiap baris subset kolom editable. Kolom computed/readOnly dan tabel printOnly ditolak, termasuk jika klien ingin menyuplai hasil hitung sendiri. Untuk draf katalog lengkap, pemanggil harus memilih proyeksi aman ini, bukan mengirim payload arsip.

Sel dibatasi maksimum 2000 unit string atau batas descriptor yang lebih kecil. Angka berupa string dengan rentang/presisi descriptor. Body UTF-8 maksimum 24576 byte. Kontrol, karakter pengaburan tertentu, surrogate rusak, pola nomor panjang/kontak/kredensial dan pengenal siswa yang terdeteksi ditolak; tidak dilakukan redaksi diam-diam. Deteksi PII bersifat heuristik, bukan jaminan mengenali semua nama bebas atau data yang sengaja disamarkan. Pemanggil tetap tidak boleh mengirim data individu.

Respons sukses tepat: fieldSuggestions, tableSuggestions, rationale, questions, verification, references. Field dan tabel hanya subset allowlist descriptor, bukan patch terhadap dokumen atau identitas. Verification selalu mewajibkan telaah guru dan pemeriksaan sumber; penilaian kepatuhan hukum dan approval otomatis selalu false. Referensi hanya pasangan ID/lokator persis dari ringkasan yang tersedia di [registry](../supabase/guru-references.json); tidak menerima URL atau sumber dari klien. Ringkasan bersifat parsial dan tidak membuktikan validitas hukum saat ini. Validator tidak dapat membuktikan kebenaran semua klaim semantik dalam teks saran; guru wajib memeriksa ulang.

JSON model yang rusak, output terpotong/refusal/tool call, key tambahan, referensi palsu, flag salah dan respons penyedia gagal ditolak seluruhnya; tidak ada fallback ke teks mentah atau approval.

## Autentikasi dan konfigurasi

Server memakai konfigurasi Supabase URL, kunci anon Supabase, dan secret Groq yang sudah digunakan proyek; nama environment masing-masing SUPABASE_URL, SUPABASE_ANON_KEY, GROQ_API_KEY. Tidak ada service-role key. Model Groq tetap model konfigurasi endpoint AI proyek (openai/gpt-oss-120b). Kunci tidak masuk pesan model maupun respons.

Server memverifikasi JWT melalui endpoint Auth user Supabase, menolak akun anonim/non-authenticated, lalu memanggil RPC tanpa argumen [pemeriksa keanggotaan aktif yang sudah tersedia](../supabase/migrations/202612070001_guru.sql:10) dengan JWT yang sama. RPC memakai identitas Auth server, memeriksa konfirmasi email, status banned/deleted dan membership aktif; izin eksekusinya sudah diberikan pada [migrasi awal Guru](../supabase/migrations/202612070001_guru.sql:29). Tidak ada ID anggota dari body, pembacaan workspace/profil/dokumen, atau operasi tulis DB.

Tidak ada blocker autentikasi dari sumber. Jika konfigurasi/RPC hilang atau tidak tersedia, endpoint fail closed; tidak pernah memakai workspace atau header klien sebagai fallback izin. Implementasi belum diuji terhadap Supabase/Groq live dan belum di-deploy. Keanggotaan diperiksa pada awal tiap permintaan, bukan transaksi atomik yang mengunci status selama inferensi.

## Batas operasional

- Maksimal empat permintaan per pengguna per menit dan satu inferensi aktif per pengguna; 120 permintaan masuk per menit dan delapan request aktif per isolate. Map maksimal 2000 akun, tanpa menyimpan dokumen.
- Rate limit hanya best-effort per isolate, bukan kuota terdistribusi atau perlindungan biaya menyeluruh. Gateway perlu perlindungan tambahan sebelum aktivasi produksi.
- Body dibaca maksimal lima detik, provider maksimal 20 detik, keseluruhan 30 detik; stream dibatalkan saat timeout atau melebihi batas.
- Prompt maksimum 65536 byte, JSON respons provider maksimum 49152 byte, output model maksimum 24576 byte, anggaran output 4000 token. Tidak ada retry/fallback provider.
- Dokumen dikirim sebagai data tidak tepercaya terpisah dari instruksi sistem; hanya descriptor dan registry server menjadi allowlist struktural. Prompt injection tetap tidak dapat dijamin hilang secara semantik; validator membatasi bentuk dan sasaran keluaran.
- Tidak ada logging request/draf/prompt/token atau detail error upstream. Respons tidak di-cache, kode error aman. Kebijakan retensi/logging infrastruktur dan penyedia eksternal tidak diubah atau dijamin oleh fungsi ini.

## Pengujian

[Unit test](../tests/guru-moderation.test.mjs) menggunakan test runner Node bawaan seperti pengujian Guru lainnya, dengan mock Auth/RPC/provider tanpa jaringan. Meliputi schema, input PII/kontrol/batas, output allowlist/referensi/flag, JWT/membership fail-closed, jalur sukses, kegagalan provider, CORS/rate limits dan pembatalan stream.

Tidak ada perubahan editor, exporter, katalog, endpoint BuKamad, migrasi DB, commit, push atau deployment dalam pekerjaan ini. Katalog yang sudah ada adalah dependensi runtime; pastikan berkas tersebut ikut tersedia dalam paket sumber saat aktivasi terpisah.
