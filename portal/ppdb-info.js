/* Simulasi edukatif: tanpa akun, jaringan, atau penyimpanan data pribadi. */
(() => {
  'use strict';
  const stages = {
    draft: ['Draft', 'Wali melengkapi data calon siswa dan memeriksa kembali isian. Draft belum masuk antrean verifikasi.', 'Lengkapi dan periksa data sebelum mengajukan.'],
    submitted: ['Diajukan', 'Pendaftaran telah diajukan. Pada sistem aktif, nomor pendaftaran diterbitkan oleh server, bukan browser.', 'Tunggu pemeriksaan petugas dan pantau status.'],
    verification: ['Dalam verifikasi', 'Petugas memeriksa data pendaftaran. Status ini belum merupakan keputusan penerimaan.', 'Pantau pemberitahuan dan catatan untuk wali.'],
    revision: ['Perlu perbaikan', 'Petugas meminta wali memperbaiki data. Catatan perbaikan akan tampil pada pendaftaran milik wali.', 'Perbaiki sesuai catatan, lalu ajukan kembali.'],
    accepted: ['Diterima', 'Keputusan diterima hanya dapat ditetapkan administrator penerimaan melalui backend yang berwenang.', 'Ikuti petunjuk resmi madrasah untuk tahap berikutnya.'],
    waitlist: ['Cadangan', 'Pendaftaran berada pada status cadangan. Status ini tidak sama dengan diterima.', 'Tunggu informasi lanjutan resmi dari madrasah.'],
    rejected: ['Ditolak', 'Keputusan pendaftaran ditetapkan oleh administrator penerimaan. Simulasi ini tidak memuat keputusan siswa nyata.', 'Hubungi panitia melalui kanal resmi jika memerlukan penjelasan.']
  };
  const select = document.querySelector('#demo-status');
  if (!select) return;
  function render() {
    const stage = stages[select.value] || stages.draft;
    document.querySelector('#demo-title').textContent = stage[0];
    document.querySelector('#demo-description').textContent = stage[1];
    document.querySelector('#demo-next').textContent = stage[2];
  }
  select.addEventListener('change', render);
  render();
})();
