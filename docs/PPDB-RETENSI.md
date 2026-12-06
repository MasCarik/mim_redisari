# Prosedur retensi PPDB — disetujui 6 Desember 2026

Kontak penanggung jawab: jrjoehero@gmail.com. Jadwal penerimaan belum ditetapkan. Tidak ada pekerjaan penghapusan otomatis/cron yang telah dipasang.

## Tugas pengelola

1. Sebelum membuka periode resmi, masukkan tanggal pemeriksaan bulanan dan tenggat penghapusan ke kalender kerja pengelola. Tenggat maksimal adalah tanggal tutup periode + satu tahun, bukan satu tahun setelah operator terakhir membuka data.
2. Periksa seluruh status dalam periode; draft, ditolak, cadangan yang tidak melanjutkan, dan pengajuan yang tidak berlanjut harus diselesaikan sebelum tenggat. Jangan mempertahankan pengajuan menggantung untuk menghindari tenggat.
3. Data diterima diserahterimakan melalui saluran privat terkontrol ke administrasi madrasah. Catat dasar kebijakan administrasi, penanggung jawab penerima, tanggal serah terima, serta retensi di sistem tujuan. Pindahkan hanya data yang diperlukan. Setelah penerimaan tujuan dikonfirmasi, tentukan penghapusan salinan portal; jangan mempertahankan tanpa batas.
4. Inventarisasi ekspor operator, salinan kerja, cadangan dan waktu kedaluwarsa cadangan penyedia. Hapus salinan kerja terkait. Jangan mengekspor data sebagai “backup penghapusan”. Jika cadangan dipulihkan, terapkan ulang penghapusan sebelum layanan dibuka.
5. Eksekusi database hanya oleh pengelola berwenang melalui akses management yang aman. Catat tiket persetujuan, periode, waktu, jumlah aplikasi/audit dihapus dan pelaksana, TANPA nama anak, telepon, alamat, atau isi formulir. Simpan bukti proses secara privat sesuai kebijakan madrasah.
6. Akun Auth digunakan bersama situs lama: jangan menghapus akun Auth massal, peran situs lama, atau tabel non-admission sebagai bagian retensi PPDB. Permintaan penghapusan akun harus menilai penggunaan layanan lain terlebih dahulu.

## Pemeriksaan metadata bulanan (baca-saja)

Gunakan query berikut melalui akses database yang disetujui; hasil hanya jumlah per periode/status, tanpa identitas anak:

```sql
select p.id, p.closes_at, p.closes_at + interval '1 year' as deletion_deadline,
       a.status, count(*) as applications
from public.admission_periods p
join public.admission_applications a on a.period_id=p.id
where p.closes_at < now()
group by p.id,p.closes_at,a.status
order by deletion_deadline;
```

## Penghapusan terkontrol

Tidak ada tombol hapus massal browser. Pengelola menyiapkan transaksi khusus untuk periode yang sudah ditinjau; jangan menjalankan query dengan UUID tebakan.

- Pastikan penerimaan sudah ditutup, tenggat diperiksa, dan status tidak melanjutkan telah ditetapkan.
- Kunci baris periode untuk mencegah perubahan bersamaan; pastikan tidak ada periode diaktifkan kembali.
- Pilih aplikasi secara eksplisit dalam periode tersebut dengan status bukan diterima dan tanggal tutup telah lewat. Tinjau jumlah saja sebelum mutasi.
- Hapus baris audit terkait terlebih dahulu karena foreign key; lalu aplikasi terpilih dalam transaksi yang sama. Cocokkan jumlah yang dihapus dengan jumlah yang disetujui. Rollback bila berbeda.
- Untuk data diterima, gunakan persetujuan serah terima terpisah, jangan sertakan dalam filter bukan-diterima.
- Jangan menghapus periode, data legacy, akun Auth bersama, atau semua tabel sekaligus. Tidak ada unggahan dokumen yang aktif saat ini; bila kelak diaktifkan, prosedur wajib diperluas untuk objek storage dan cadangannya sebelum menerima berkas.

Prosedur ini merupakan kontrol manual operasional; kebijakan tertulis tidak dengan sendirinya menghapus data. Pengelola wajib menjadwalkan dan membuktikan pelaksanaannya sebelum ada pendaftaran nyata.
