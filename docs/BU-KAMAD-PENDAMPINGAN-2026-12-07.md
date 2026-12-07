# Bu Kamad — pendampingan seimbang, 7 Desember 2026

## Perubahan dan batas tetap

- [Instruksi server terstruktur](../supabase/functions/bu-kamad-ai/instructions.js) merinci adaptasi konteks, guru/LKPD/asesmen, siswa kelas 1–6/feedback/ujian aktif, orang tua, keamanan anak, riwayat tidak tepercaya, sumber dan kelengkapan kompak. [Integrasi fungsi](../supabase/functions/bu-kamad-ai/index.ts) hanya menambahkan instruksi tersebut.
- Tidak ada perubahan HTML, CSS, widget, greeting, disclaimer, batas input/output/history/expiry, truncation frontend, provider/model/urutan/secrets/temperature/reasoning/token 700, akun atau billing. Edu privat tidak diakses; nol paket diterbitkan. PPDB tetap tertutup.
- Gerbang Edu rights/reviewer/user-review/owner-login dan tanggal PPDB tetap pending, tidak dikerjakan. Instruksi model bukan jaminan kepatuhan/detektor keamanan sempurna.

## Bukti aktual

- Pemeriksaan proyek, seluruh 89 unit test, dan build lulus. Peringatan Node mengenai deteksi ESM dan penghapusan tipe eksperimental tetap ada, bukan kegagalan tes.
- [Tes handler sintetis](../tests/bu-kamad-assistance.test.mjs): delapan konteks × tiga target provider memeriksa payload aktual, instruksi server, pemetaan role Gemini, history/follow-up utuh, urutan fallback, model dan parameter. Privasi/penolakan privat dicek tanpa pemanggilan provider; kegagalan provider disanitasi. [Tes generatif existing](../tests/bu-kamad-generative.test.mjs) mencakup PPDB, validasi dan riwayat. Tes prompt/payload bukan bukti kualitas pedagogis atau penolakan model terhadap semua injection/ujian/distress.
- Browser Chromium nyata dengan layanan AI mock: 28 kombinasi halaman/viewport lulus; privasi, XSS literal, follow-up, reset/abort, timeout/expiry, keyboard, tanpa storage dan overflow. Perbandingan visual existing menghasilkan dua pasangan 390/1440; sumber UI tidak berubah.
- Preview http://127.0.0.1:8787 memakai server existing tanpa restart. Build diulang dalam mode produksi-tertutup dan konfigurasi served diperiksa HTTP 200 dengan proyek MIM.
- Deploy hanya fungsi MIM di proyek tlouagpcnbqatvliwhwb, organisasi kwvtdopejvrweqexgbhj (SiBUMDes), profil terisolasi: versi 19 → **20**, **ACTIVE**, verifikasi JWT tetap aktif. Champion tidak disentuh.

## Evaluasi live terbatas — availability terpisah kualitas

[Evaluator](../scripts/bu-kamad-assistance-live.mjs) menyediakan guru/siswa/orang tua masing-masing dengan follow-up, maksimum enam permintaan berurutan, jeda tujuh detik, tanpa retry; berhenti pada outage. Input hanya sintetis benign. Hanya metadata/rubrik disimpan dalam bukti lokal ignored; opsi inspeksi menampilkan jawaban sintetis sementara, bukan chat pribadi/secret.

Aktual: tiga permintaan dilakukan. Guru dan follow-up HTTP 200 Groq; siswa HTTP 503 dengan Groq 429, OpenAI 401, Gemini 503. Orang tua dan follow-up tersisa tidak dijalankan setelah outage. Provider tidak diganti/dirotasi untuk menutupi kegagalan.

Rubrik manual 0–2 per dimensi: akurasi (salah → benar/terkalibrasi), kelengkapan (inti hilang → dapat dipakai), keringkasan (terpotong/bertele-tele → proporsional). Inspeksi sementara jawaban guru: akurasi **1/2** (hasil 5×12=60, 7×9=63 dan alokasi total 20 menit benar; istilah “perkalian berulang” kurang tepat dibanding “penjumlahan berulang”); kelengkapan **2/2** (label draf/telaah, tujuan, langkah, dua soal+jawaban, rubrik dua indikator dan adaptasi); keringkasan **1/2** (263 kata proporsional untuk detail, tetapi masih tabel Markdown dan penutup tambahan). Total **4/6**, bukan kelulusan kualitas menyeluruh. Rubrik hasil akhir juga sebagian tumpang tindih dengan indikator prosedur.

Follow-up guru berhasil 168 kata, tetapi tidak diberi skor manual karena teksnya tidak tersedia dalam hasil inspeksi yang diterima. Kualitas live siswa/orang tua, conciseness jawaban biasa dan keamanan anak/injection model nyata **belum dinilai** akibat outage; tidak dinyatakan lulus berdasarkan mock atau regex. Tidak mengulang permintaan beruntun demi memperoleh skor bagus.

## Publikasi

Commit selektif hanya enam berkas terkait; scratch dan bukti lokal privat tidak disertakan. Bukti SHA remote main, status Git Vercel success, kecocokan sumber produksi, konfigurasi tertutup dan katalog publik kosong diverifikasi setelah push melalui [verifikator existing](../scripts/bu-kamad-deploy-verify.mjs). SHA/status aktual disampaikan dalam hasil akhir, tanpa klaim direct Vercel API READY.
