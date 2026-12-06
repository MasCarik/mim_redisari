# Edu Hub — kontrak frontend untuk parent backend

## Batas pekerjaan

Frontend katalog publik: [katalog](../edu/index.html), [detail](../edu/detail.html). Pengelolaan privat: [ruang kerja](../portal/edu/index.html), noindex/nofollow. Tidak ada materi draft, identitas penulis/reviewer, bukti dampak, atau lisensi nyata yang ditanam pada aset statis. Fixture sintetis hanya di tes yang tidak disalin ke hasil build. Tujuh navigasi utama website dipertahankan; integrasi hanya lewat portal dan tautan kontekstual Inspirasi. Aplikasi PPDB tidak diubah.

SQL, otorisasi server/RLS, provisioning peran, data nyata, pengujian backend/deployment dan dokumentasi operasional deployment menjadi tanggung jawab parent. UI bukan batas keamanan.

## Transport dan konfigurasi

Gunakan konfigurasi publik existing dari [konfigurasi portal](../portal/config.js), yaitu window.MIM_PORTAL_CONFIG dengan supabaseUrl HTTPS proyek dan publishableKey sb_publishable_. Build tetap menggunakan variabel eksplisit PPDB_SUPABASE_URL dan PPDB_SUPABASE_PUBLISHABLE_KEY melalui pipeline existing; tidak ada fallback ke proyek lama atau konfigurasi Inspirasi. Tanpa konfigurasi: katalog informatif kosong, login/simpan nonaktif. Konfigurasi yang valid tidak menjamin RPC sudah aktif.

Semua RPC menggunakan POST JSON pada /rest/v1/rpc/nama dengan apikey publik. edu_catalog tidak mengirim bearer sesi privat. RPC lainnya memakai bearer access token hasil Auth REST. Cache no-store, credentials omit; tidak ada SDK eksternal atau penyimpanan browser.

Auth: POST /auth/v1/token?grant_type=password untuk login akun existing; refresh token lewat grant_type=refresh_token ketika sisa sesi <30 detik; GET /auth/v1/user memvalidasi callback sebelum sesi diterima; POST /auth/v1/logout untuk keluar. Sesi hanya di memori tab, dibersihkan saat keluar/pagehide/401. Reload memerlukan login ulang. Tidak ada signup, reset, undangan otomatis, atau perubahan kata sandi.

Callback hash shared Auth dikenali dan URL dibersihkan sebelum validasi/network/error display, mempertahankan pathname dan query tanpa fragment. access_token, refresh_token, expires_in positif diperlukan. Duplikasi parameter auth, error, recovery dan invite ditolak dengan pesan generik; invite/recovery harus diselesaikan di portal autentikasi asal. Token tidak dicetak atau disimpan. Callback tidak memberi peran: backend memvalidasi bearer dan mengembalikan peran Edu.

## RPC wajib

- edu_catalog() → array record {id, version, payload, published_at}. Hanya materi published yang sudah direview; tidak mengembalikan author_id/reviewer_id/private notes. published_at timestamp ISO valid, version integer >=1. Katalog belum memiliki data harus mengembalikan [] (bukan null). Frontend detail memilih UUID dari hasil RPC publik yang sama, tidak memanggil workspace.
- edu_workspace() → objek JSON {roles: array string, items: array record {id, version, state, payload, author_id, reviewed_version, reviewer_id}, user_id}. Semua ID UUID; reviewer_id dan reviewed_version null jika belum ditinjau. Hanya item yang boleh dibaca pemanggil. Peran tidak diambil dari PPDB atau metadata user.
- edu_save(p_id uuid|null, p_version int, p_payload jsonb) → uuid langsung sebagai JSON string. Baru: p_id null, p_version 0. Edit: id dan versi snapshot. SAVE ONLY menaikkan versi (baru dimulai 1); save wajib membatalkan reviewed_version/reviewer_id/persetujuan lama. Frontend selalu reload setelah konfirmasi.
- edu_transition(p_id uuid, p_version int, p_action text, p_note text) → nilai JSON atau 204; frontend hanya menunggu keberhasilan lalu reload. Aksi allowlist submit/approve/publish/withdraw. Transisi TIDAK menaikkan version. Backend wajib memeriksa versi DAN status sumber secara atomik, bukan versi saja. Catatan maksimal 1000 karakter; penarikan membutuhkan alasan >=5 karakter.

## Peran dan status yang diharapkan UI

Nama peran yang dipakai UI: edu_author, edu_reviewer, edu_publisher. Peran yang tidak dikenali (termasuk admin/operator PPDB) tidak mengaktifkan kontrol. Tidak ada peran implisit superuser pada frontend; parent perlu menyesuaikan kontrak bersama jika nomenklatur backend berbeda.

- edu_author: buat draft, edit milik sendiri di draft/withdrawn; submit milik sendiri draft/withdrawn → submitted.
- edu_reviewer: approve submitted → approved; reviewer harus berbeda dari author_id. UI meminta pemeriksaan tujuan, langkah, asesmen, adaptasi, atribusi dan hak penggunaan.
- edu_publisher: publish approved → published hanya jika reviewed_version sama dengan version dan reviewer_id berbeda dari author_id; withdraw published → withdrawn.
- Penulis dapat withdraw milik sendiri pada submitted/approved → withdrawn untuk memperbaiki; publikasi yang sudah terbit harus ditarik penerbit.
- Tidak ada aksi reject/delete di kontrak ini. Alur koreksi menggunakan withdraw, edit/save, submit, review ulang. Parent harus memastikan penarikan publik langsung menghilangkan item dari katalog dan menonaktifkan persetujuan untuk publikasi ulang tanpa review.

Guard frontend hanya UX. Backend wajib mengulang semua pemeriksaan, menjaga pemisahan penulis/reviewer, validasi hak, akses baca, concurrency dan status atomik. Karena transition tidak menaikkan versi, guard status sumber harus diterapkan pada SET/UPDATE yang sama, bukan cek terpisah yang rawan balapan.

## Payload persis dan standar pedagogis

Objek flat dengan tepat 12 kunci string biasa: title, objectives, grade, theme, kind, tools, steps, assessment, adaptation, sources, author, license. Tidak ada HTML, URL attachment, array sumber, nested object, atau atribut tambahan. Renderer memakai textContent; sumber selalu teks biasa meskipun berisi URL dan tidak dibuat hyperlink.

- grade: string 1, 2, 3, 4, 5, 6.
- theme: literasi-numerasi / akhlak / pembelajaran-aktif.
- kind: sumber-ajar / praktik-baik.
- license: izin-tertulis / CC-BY-4.0 / CC-BY-SA-4.0 / CC0-1.0.
- title wajib untuk save, maksimum 180 karakter; string lain maksimum 10000 karakter. Draft awal boleh kosong pada author/license dan isi naratif lain, tetapi grade/theme/kind harus nilai valid dan semua 12 kunci wajib hadir.
- Sebelum submit/approve/publish semua kolom harus bermakna: bukan kosong/tanda saja, narasi minimal 3 karakter. Ini pemeriksaan mekanis saja, bukan bukti pedagogis, kepemilikan atau izin. Reviewer manusia memeriksa isi serta bukti hak/atribusi yang dijelaskan pada sources. Pemilihan lisensi bukan otomatis pemberian hak.

Inspirasi tetap opini/pengalaman, tidak otomatis merupakan sumber ajar yang lolos review. Edu wajib memuat tujuan, kelas, alat, langkah, asesmen dan adaptasi yang dapat digunakan guru secara kontekstual; tidak mengklaim dampak terukur. Kelas privat/tugas/umpan balik masih masa depan.

## URL, tampilan, dan pengujian

Detail memakai /edu/detail.html?id=UUID; parameter ID ganda/tidak valid ditolak. Share hanya URL canonical origin + UUID, bukan token/hash/query asal. Cetak menyembunyikan navigasi dan kontrol. Error/loading/empty/offline tersedia, filter pencarian + kelas/tema/jenis dapat digabung. Font lokal, emerald/mint/gold, target kontrol minimal 44px, fokus keyboard, layout 390px dan reduced motion.

Unit: [tes Edu](../tests/edu.test.mjs). Jalankan npm run check untuk seluruh tes dan build. Browser: [skrip browser Edu](../scripts/edu-browser-test.mjs), jalankan node scripts/edu-browser-test.mjs dengan preview hasil build existing di port 8787 (atau EDU_BROWSER_URL). Skrip mengimpor chromium dari skrip browser PPDB sesuai permintaan; impor tersebut juga menjalankan smoke PPDB existing. Browser Edu memakai route mock sintetis untuk katalog/error/offline/Auth/alur kerja; tidak membuktikan backend/RLS produksi. Tidak ada server/deploy yang dijalankan oleh skrip Edu.
