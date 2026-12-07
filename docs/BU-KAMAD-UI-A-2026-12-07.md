# Pemulihan kandidat A Beranda — 7 Desember 2026

## Target yang disetujui

Sumber visual adalah widget inline Beranda pada commit ba3ba51 (sejak f244131), bukan antarmuka FAQ a263704. Komponen bersama di [widget](../assets/bu-kamad.js) dan [stylesheet](../assets/bu-kamad.css) mempertahankan panel besar, header hijau #075c43, avatar bundar berbingkai putih, disclaimer terpisah, bubble salam, input “Tulis pertanyaan…”, tombol Kirim dan launcher ✦ tetap terlihat sekaligus bisa membuka/menutup. Tidak ada menu peran/kelas, kartu status atau tombol reset besar. Satu widget per tujuh halaman; header bersama tidak diubah.

Geometri target: desktop 440×720 pada viewport tinggi 900; mobile 374×702 pada 390×900, offset bawah panel 95/82 piksel. [Pembanding](../scripts/bu-kamad-visual-compare.mjs) merender sumber historis tanpa script/network lama dengan font yang dinormalisasi. Panel, header, avatar dan form dibandingkan pada 390 dan 1440; panel exact, toleransi subpiksel kurang dari 2px pada komponen (header terukur berbeda 1px). Screenshot berpasangan lokal: .vercel/screenshots/ui-restored-compare/old-390.png, current-390.png, old-1440.png, current-1440.png. Tidak mengklaim pixel-perfect.

Perbedaan disengaja: disclaimer privasi eksplisit dan kontrol hapus kecil bergaris bawah; input 16px untuk menghindari zoom iOS, target tutup 44px; tinggi minimum historis dihapus untuk viewport pendek, batas tinggi memakai visual viewport sekaligus dynamic viewport. Launcher mengikuti visual viewport dan tidak menutupi form. Disclaimer dapat scroll pada tinggi sangat pendek. Salam tetap asisten digital, bukan persona manusia. Tidak mengambil ulang logic jaringan atau instruksi sistem browser historis.

## Perilaku server

[Prompt server](../supabase/functions/bu-kamad-ai/index.ts:6) menetapkan jawaban biasa 1–3 kalimat pendek, kira-kira maksimal 60 kata; fakta sederhana satu kalimat. Tidak ada judul/pengantar/penutup repetitif, konteks tak diulang, satu klarifikasi hanya bila perlu. Permintaan detail, langkah, rubrik atau draf lengkap mendapat uraian proporsional tanpa batas ringkas default. Kelengkapan komponen wajib didahulukan agar anggaran existing cukup; bukan clipping frontend atau pemotongan kalimat. PPDB diberi status tertutup jika model belum menyatakannya, tanpa menggandakan pernyataan tertutup yang sudah ada.

Fungsi existing MIM saja telah diterapkan lewat profil terisolasi: proyek tlouagpcnbqatvliwhwb, organisasi SiBUMDes. Versi final 19 ACTIVE, verify_jwt tetap true. Versi antara 17/18 diuji lalu prompt rinci diperjelas karena contoh multi-bagian belum mencakup diferensiasi sebelum anggaran keluaran habis. Urutan Groq → OpenAI → Gemini, semua model, temperature/reasoning, batas 700 token, secrets, gateway, timeout, privasi/grounding tetap. Tidak ada konfigurasi akun atau provider yang diubah.

## Bukti dan batas uji

- Pemeriksaan penuh dan build lulus, 84 unit test, termasuk aturan prompt, anggaran provider, PPDB tidak terduplikasi, validasi role/context dan keamanan existing.
- Chromium lokal: tujuh halaman × 320/390/768/1440, seluruh 28 kombinasi lulus; closed/open/scroll, ukuran normal, launcher toggle dan aria-expanded, fokus/Escape, send/typing, riwayat follow-up, XSS literal, sensitive tidak dikirim, link allowlist/error, reset/abort, timeout/expiry, tinggi 480/360. AI pada matriks dimock; resize/visual viewport bukan bukti keyboard perangkat fisik.
- Pembandingan sumber historis pada 390/1440 lulus geometri dalam toleransi tersebut, screenshot aktual ditangkap. Tidak hanya perkiraan dari deskripsi.
- Header: 42 kombinasi plus delapan shell nested lulus. Recovery: 20 skenario sintetis lulus. Tidak memakai identitas/sandi pengguna nyata.
- Panggilan nyata benign v19: konsep pecahan HTTP 200 Groq 13 kata/1 kalimat; follow-up buah HTTP 200 Groq 30 kata/2 kalimat; permintaan draf rinci HTTP 200 Groq 280 kata dengan label draf perlu telaah guru, rubrik dan diferensiasi. Hanya hitungan/assertion/metadata yang disimpan dalam bukti; tidak ada remote raw-chat logging ditambahkan.
- Panggilan PPDB berikutnya HTTP 503: Groq 429, fallback OpenAI 401 dan Gemini 503. Ini batas availability nyata, bukan tes yang dinyatakan lulus. Tidak mengubah konfigurasi/fallback untuk menyembunyikannya dan tidak melakukan retry beruntun/load test. PPDB fail-closed tetap teruji unit/mock dan pengaturan produksi tidak diubah.
- Preview dist dibangun ulang dari konfigurasi publik produksi tertutup dan server existing 127.0.0.1:8787 dipakai ulang. Build default check sempat menghasilkan staging kosong sebelum rebuild-closed; hasil akhir preview production-closed.

## Publikasi

Commit hanya berkas Bu Kamad terkait, pengujian, tooling terisolasi dan dokumen ini. Scratch/unrelated tidak disertakan, tidak stage-all, tidak mengubah identitas Git/GCM. [Verifikasi](../scripts/bu-kamad-deploy-verify.mjs) harus membuktikan SHA main remote exact, status Vercel Git success dan sumber produksi identik sebelum laporan final. READY API langsung tidak diklaim bila akses API 403. Produksi: https://mim-redisari.vercel.app/ . Bukti akhir SHA/URL deployment berada di hasil verifikator dan laporan penyelesaian, bukan diasumsikan dari push.

PPDB tertutup, enam draft privat, review gate, auth recovery, header bersama serta konfigurasi keamanan tetap di luar perubahan.
