# Edu Hub — pengukuran jujur dan rencana kelas privat

## Baseline dan batas klaim

Baseline backend 6 Desember 2026: tiga kerangka privat, nol published, belum ada penggunaan kelas yang diverifikasi. Hasil uji teknis membuktikan kontrol yang diuji, bukan dampak pembelajaran, jumlah guru aktif atau keberhasilan sekolah. Tidak ada telemetry baru, pixel, penghitung kunjungan/penggunaan palsu atau angka dampak di UI. Log provider bukan bukti materi dipakai mengajar.

## Rencana pengukuran manual, belum diaktifkan

Setelah materi nyata memperoleh izin dan review independen, pengelola dapat menjalankan pilot yang disetujui. Tentukan periode, tujuan, penanggung jawab dan izin sebelum pengumpulan; jangan membuat tabel/telemetry otomatis dalam tahap ini.

| Pertanyaan | Bukti minimum | Batas interpretasi |
| --- | --- | --- |
| Apakah katalog memiliki isi layak? | Jumlah materi published dan versi/review dari audit terpercaya pada tanggal evaluasi | Bukan jumlah penggunaan kelas; jangan menjumlah snapshot sebagai materi baru |
| Apakah materi dapat dipakai? | Catatan sukarela guru tentang materi/versi, konteks kelas, durasi, adaptasi dan hambatan | Sampel sukarela, tidak representatif; akses tautan bukan penggunaan |
| Apakah rancangan sesuai? | Review tujuan–langkah–asesmen–adaptasi, perbaikan yang diminta dan alasan | Kelengkapan checklist bukan hasil belajar |
| Apakah pilot membantu? | Rubrik yang ditetapkan di muka dan ringkasan agregat sebelum/sesudah bila diizinkan | Tidak menyimpulkan sebab-akibat tanpa desain evaluasi yang memadai |
| Apakah operasi aman? | Konflik versi/keluhan hak/penarikan dan waktu penanganan dari catatan yang direview | Data kecil dan pelaporan tidak lengkap harus dinyatakan |

Minimalkan data: tidak mengumpulkan nama/NISN/nilai individu murid, foto, jawaban atau rekaman kelas dalam Edu saat ini. Jika pilot memerlukan data tambahan, lakukan review hukum/kebijakan, dasar izin dan pemisahan penyimpanan lebih dahulu. Tetapkan akses terbatas, tanggal evaluasi/penghapusan, prosedur pencabutan dan agregasi. Bukti evaluasi privat tidak ditempel pada sumber publik. Laporan selalu menyertakan ukuran sampel, periode, data hilang, keterbatasan dan perbedaan antara rencana dan hasil aktual. Belum ada hasil pilot yang dapat dilaporkan.

## Kelas privat — rancangan saja

Kelas, enrollment, tugas, pengumpulan dan umpan balik murid **belum tersedia**. Tidak membuat tabel/endpoint baru dan tidak menyalakan layanan kelas dalam integrasi ini. Jangan menyebutnya LMS aktif atau mengarahkan murid mengunggah data.

Konsep skema mendatang (bukan SQL siap diterapkan): kelas privat memiliki pengajar/lingkup institusi; keanggotaan eksplisit mengikat akun yang disetujui dengan peran; tugas mengacu snapshot versi materi; pengumpulan hanya dapat diakses murid terkait dan pengajar berwenang; umpan balik privat terikat tugas/pengumpulan. Katalog publik tetap terpisah dari kelas dan data murid.

Gerbang sebelum pembangunan:

1. Konfirmasi kebutuhan, penanggung jawab, batas usia, persetujuan orang tua/sekolah yang diperlukan dan identitas pengajar/murid; tanpa akun atau role implisit dari PPDB.
2. Model ancaman dan RLS default-deny untuk tiap objek; isolasi antar kelas/institusi, kontrol enrollment eksplisit dan uji negative-case IDOR.
3. Batas penyimpanan privat, tipe/ukuran unggahan, pemindaian berkas, URL akses singkat, tidak ada bucket publik atau tautan file murid di katalog.
4. Retensi, ekspor/penghapusan, pencabutan keanggotaan, audit akses, respons insiden dan biaya disetujui sebelum provisioning.
5. Kontrak/migrasi baru direview, uji terisolasi serta akses authenticated lintas peran dibuktikan sebelum pilot. Jangan memakai akun palsu atau membuka data live untuk demonstrasi.

Identitas reviewer publik juga memerlukan persetujuan dan kontrak baru; lihat [panduan operator](EDU-OPERATOR.md). Pengembangan masa depan tidak memberi izin menerbitkan tiga kerangka awal.
