# Dua jalur sesi Supabase

Dua profil CLI terpisah disediakan melalui [package.json](../package.json). Implementasi berada di [scripts/supabase-session.mjs](../scripts/supabase-session.mjs).

| Jalur | Profil CLI | Proyek tujuan | Organisasi |
|---|---|---|---|
| TKA TryOn Champion | tka-champion-johan-digital-lab | xhuceetgvzcnoiwvbrdu | Johan Digital Lab, adkyjldfvrfccyomormi |
| MIM Redisari | mim-redisari | tlouagpcnbqatvliwhwb | SiBUMDes (informasi pemilik; ID organisasi belum terverifikasi melalui CLI) |

Proyek Champion diidentifikasi dari proyek Supabase bernama TKA-TryOn yang terlihat pada organisasi Johan Digital Lab. Proyek MIM diidentifikasi dari pemeriksaan resmi Supabase pada commit GitHub. Pemilik mengoreksi organisasi Supabase MIM menjadi SiBUMDes pada 6 Desember 2026. Nama tka-try-on/mim-redisari adalah jalur Vercel, bukan nama organisasi Supabase. Alamat email login tidak disimpan dalam dokumentasi repositori publik.

Pemeriksaan ulang setelah koreksi masih menunjukkan sesi bawaan hanya memiliki akses ke Johan Digital Lab dan JohanBelajarBisnis. Profil mim-redisari belum berhasil login. Karena itu, ID SiBUMDes dan keanggotaan proyek belum diverifikasi melalui CLI; jangan mengganti referensi proyek atau menjalankan migrasi berdasarkan nama organisasi saja.

## Penggunaan di terminal proyek ini

- Login Champion: `npm run supabase:champion:login`
- Periksa Champion: `npm run supabase:champion:check`
- Login MIM Redisari: `npm run supabase:mim:login`
- Periksa MIM Redisari: `npm run supabase:mim:check`

Pastikan browser memakai akun yang sesuai saat menyetujui login. CLI mengelola kredensial profil di luar repositori. Jangan mengirim token, kode verifikasi, atau password melalui chat, maupun menambahkannya ke berkas proyek.

## Pengaman dan batasan

- Sesi bawaan tidak dihapus, disalin, atau dipindahkan otomatis.
- Kedua profil baru memerlukan login tersendiri. Pembuatan jalur tidak berarti autentikasi sudah selesai.
- Pemeriksaan menolak token global dan override profil untuk mencegah pemakaian akun yang salah.
- Pemeriksaan hanya berhasil jika proyek tujuan terlihat melalui profil tersebut; organisasi Champion juga harus cocok.
- Konfigurasi publik profil tersedia di [profil Champion](../supabase/profiles/champion.json) dan [profil MIM](../supabase/profiles/mim.json); keduanya tidak berisi token.
- Lokasi home proses CLI dipisahkan per profil di direktori .supabase-sessions milik pengguna Windows, di luar repositori. Ini memisahkan berkas token cadangan tanpa mengubah home terminal induk.
- CLI versi ini dapat mencoba kredensial legacy. Pemeriksaan wrapper menolak hasil dari sumber legacy/global dan hanya menerima kredensial profil terpilih atau berkas cadangan pada home khususnya. Log debug ditangkap internal, tidak ditampilkan.
- Tidak ada fallback hasil pemeriksaan ke profil bawaan atau proyek lain.
- Hanya login dan pemeriksaan baca-saja yang disediakan. Tidak ada migrasi, deployment, penghapusan, atau perubahan database.
- Tidak mengubah sesi aplikasi browser, Auth portal, Vercel, atau workspace Champion di luar repositori ini.
- Referensi MIM adalah backend website yang sudah ada, bukan izin untuk memasang migrasi PPDB uji pada database tersebut.
- Metadata lokal Supabase diabaikan oleh Git; build publik tidak menyertakan skrip sesi atau kredensial.

## Hasil pemeriksaan awal

Pengujian lokal: 20 lulus. Kedua profil baru belum berhasil mengakses proyek pada pemeriksaan awal. Aktivasi harus dibuktikan dengan pemeriksaan profil setelah login, bukan diasumsikan dari login dashboard atau status GitHub.
