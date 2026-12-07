# Bu Kamad: kelengkapan, hitungan, dan Word — 7 Desember 2026

## Lingkup dan deployment

Baseline 63bc464a32687660b463145a3bec9a90be4384d0. Hanya Bu Kamad, tes dan bukti terkait. Shell/header/avatar/launcher/greeting dan CSS tetap. Fungsi MIM tlouagpcnbqatvliwhwb: v20 → v21 → **v22 ACTIVE**, verify_jwt=true, profil MIM terisolasi. Model/urutan/akun/secrets/billing tidak diubah: Groq openai/gpt-oss-120b → OpenAI gpt-5.4-mini → Gemini gemini-3.8-flash. Champion tidak disentuh.

## Batas nyata

- Anggaran server: biasa 1000 token; permintaan rinci 4000; N soal 1600+400N, maksimum 6000. Sepuluh soal 5600 token. Target bahasa biasa tetap 1–3 kalimat sekitar 60 kata, bukan janji batas keras.
- Input 6000 karakter; jawaban 24000; riwayat 13 pesan / 80000 karakter; body 360000 byte (mengakomodasi UTF-8); idle expiry 15 menit. Giliran lama dilepas per pasangan, dengan pemberitahuan UI bila konteks berkurang. Jawaban tidak diiris diam-diam.
- Timeout per provider 28 detik, keseluruhan 90, client 100. Maksimal satu panggilan per provider per request (tiga total), tanpa retry otomatis. Jawaban parsial tidak memicu panggilan penyambungan otomatis. Tombol Lanjutkan maksimal dua kali berturut-turut; pengguna tetap bisa membuat permintaan baru.
- Finish stop/STOP, length/MAX_TOKENS, safety/refusal, finish tidak diketahui, kosong, keluaran terlalu panjang ditangani. Safety tidak menawarkan lanjut. Tidak semua kelengkapan semantik prosa dapat dibuktikan otomatis.
- Kegagalan dibedakan berdasarkan bukti HTTP/timeout/network; campuran penyebab tidak disederhanakan menjadi semua rate-limit. Coba ulang eksplisit mengirim kembali pending turn yang sama beserta konteks sebelumnya. Pertanyaan belajar gagal tidak diganti FAQ PPDB. Referensi lokal hanya untuk topik navigasi/informasi sekolah yang relevan dan diberi label.
- Riwayat hanya memori tab, tanpa log isi chat atau penyimpanan server. Reset/expiry/pagehide membatalkan permintaan dan menginvalidasi respons terlambat. Teks model tidak menjadi HTML.

## Kalkulator aktual, bukan prompt saja

Model tetap generatif: memilih/mengekstrak operasi dan dimensi dari pengguna/riwayat ke JSON. Server memvalidasi schema tertutup, tipe angka, finite, positif, dimensi <=10000, pi allowlist, segitiga valid, hasil finite <=1e15. Server menghitung, menyusun soal dengan data yang sama, kunci, satuan dan pembahasan. Tidak ada eval atau eksekusi kode model.

Cakupan 10 rumus: volume balok, prisma segitiga sama sisi, luas selimut tabung, volume limas persegi, volume kerucut, luas bola, dimensi balok dari volume/tinggi/rasio, luas permukaan prisma persegi, volume limas beralas segitiga sama kaki, radius tabung dari volume/tinggi/pi. Satuan cm/cm²/cm³. Akar dipertahankan (eksak untuk prisma sama sisi) dan pendekatan enam desimal. Soal baru dianjurkan sederhana; data pengguna tidak boleh diganti agar bulat.

Pengujian numerik kasus asli:
1. 120 cm³.
2. 90√3 ≈155,884573 cm³, bukan 180.
3. 301,44 cm².
4. 189 cm³.
5. 75,36 cm³, bukan 226,08.
6. 314 cm².
7. l=√30≈5,477226 cm; p≈10,954451 cm, bukan 6/12.
8. 272 cm², bukan 172.
9. tinggi alas12, luas alas60, volume120 cm³.
10. √(1500/47,1)≈5,643326 cm.

Hanya hitungan soal yang dirender dari schema valid diberi penjelasan diperiksa kalkulator. BUKAN jaminan ekstraksi model selalu sama dengan maksud pengguna, verifikasi kurikulum, semua matematika, atau pembuktian keamanan anak oleh unit test. Soal tak didukung/data kurang harus diklarifikasi; JSON invalid tidak menjadi kunci. Prosa yang melewati kalkulator diberi status belum diperiksa/belum lengkap. Maksimum 10 soal terstruktur per jawaban; permintaan >10 tidak dilabeli lengkap. Followup koreksi merender ulang paket agar konsisten, bukan mengulang kunci lama sebagai benar.

## Word lokal

Penulis OOXML/ZIP STORE minimal buatan proyek, tanpa dependency baru, CDN, macro, gambar, link eksternal atau penyimpanan privat. Tiga part wajib: content types, package relationship, document. CRC32/central directory, UTF-8, XML escaping, paragraf per newline; matematika Unicode dipertahankan. Build existing assets allowlist mencakup modul; CSP tidak perlu dilonggarkan. Tidak ada lisensi/penulis terverifikasi yang dikarang; bukan menggunakan paket pihak ketiga baru yang perlu lisensi tambahan.

Tombol Unduh Word pada jawaban dan permintaan singkat eksplisit seperti “tolong unduh word” mengekspor materi terakhir, bukan seluruh chat. Lanjutan prosa digabung secara terbatas; paket soal terstruktur pengganti tidak digabung dua kali. Label draf/perlu telaah dan status tidak lengkap ditulis dalam dokumen. Reset/abort tidak memunculkan materi lama. Word bukan lampiran server. ZIP/XML serta download Chromium diuji, **belum dibuka manual di Microsoft Word/LibreOffice**.

## Bukti uji dan batas live

- Seluruh unit suite final: 98 lulus. Bu Kamad Node22: 25 lulus. Warning module type/experimental TypeScript stripping bukan kegagalan; tidak mengubah manifest lintas aplikasi.
- Chromium matrix existing 28 kombinasi (320/390/768/1440 × tujuh halaman): history, XSS, privacy, local school fallback, reset/abort/expiry, viewport.
- Perbandingan geometri historis shell A pada390/1440 lulus: panel/header/avatar/form tetap; screenshot berpasangan lokal. Tidak mengklaim pixel-perfect keseluruhan halaman.
- Acceptance **AI sintetis** pada390/1440: 10 nomor+kunci+pembahasan, followup, rewrite, tombol Word dan permintaan Word tanpa call model, pending retry payload identik, tidak ada PPDB fallback belajar, lanjut maksimal2, reset/stale. Bukan bukti kualitas generatif live.
- ZIP unduhan aktual390/1440 dan unit fixture dibuka menggunakan .NET ZipFile; semua XML diparse valid. Escaping/newline/Unicode dan tidak memasukkan pesan user diuji.
- Live v21: dua giliran sintetis, tanpa retry. Giliran1 Groq200,10 nomor beserta kunci/pembahasan tetapi keluar prosa, tidak melalui kalkulator; radius5,65 salah pembulatan dua desimal (harus5,64). Penilaian manual: akurasi1/2, kelengkapan2/2, kepadatan2/2; **bukan lulus kualitas**. Giliran2 Groq429, OpenAI401, Gemini timeout. Berhenti; followup/rewrite/Word/recovery live tidak dinilai tuntas.
- Berdasarkan temuan itu v22 menambahkan mode JSON penyedia dan prosa bypass tidak boleh complete/verified; regresi aktual handler lulus. **v22 belum diuji ulang live setelah429**; kompatibilitas mode JSON dan kualitas ekstraksi semua provider belum terbukti langsung. Tidak menyatakan backup sehat atau penerimaan live penuh lulus. Ketersediaan adalah batas eksternal yang masih ada.
- Bukti sintetis/metadata/download/screenshot disimpan lokal pada direktori diabaikan .vercel; tidak menyimpan chat pribadi atau kredensial.

Preview existing http://127.0.0.1:8787 menggunakan build production-closed terbaru, tanpa memulai ulang server. Bukti SHA Git/Vercel dan production source match dicatat pada laporan penyelesaian; direct Vercel READY tidak boleh diasumsikan dari Git status.
