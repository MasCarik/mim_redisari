import {zipStore, xml} from './exporter.js';

export const grades = Object.freeze([
  {grade: '1', roman: 'I', phase: 'A', guidance: 'Gunakan benda konkret, gambar, demonstrasi dan instruksi lisan satu langkah. Sediakan bantuan membaca dan jeda kegiatan.'},
  {grade: '2', roman: 'II', phase: 'A', guidance: 'Hubungkan benda konkret dengan gambar dan kalimat pendek. Periksa pemahaman secara lisan sebelum tugas tertulis.'},
  {grade: '3', roman: 'III', phase: 'B', guidance: 'Hubungkan pengalaman konkret dengan bacaan pendek dan representasi. Pecah tugas bertahap dan gunakan kelompok fleksibel.'},
  {grade: '4', roman: 'IV', phase: 'B', guidance: 'Gunakan tabel sederhana, perbandingan dan penjelasan alasan. Kurangi bantuan bertahap sesuai bukti pemahaman.'},
  {grade: '5', roman: 'V', phase: 'C', guidance: 'Gunakan masalah kontekstual, bukti dan pembagian peran. Sediakan bantuan bacaan serta kesempatan menerima umpan balik dan merevisi karya.'},
  {grade: '6', roman: 'VI', phase: 'C', guidance: 'Kembangkan sintesis, argumen berbukti dan kemandirian menuju jenjang berikutnya. Susun tugas bertahap dan refleksi strategi belajar.'},
].map(Object.freeze));
export const formats = Object.freeze({ringkas: 'Rencana pembelajaran ringkas',pengembangan: 'Rencana pembelajaran pengembangan / modul ajar'});
export const sources = Object.freeze([
  {title: 'Permendikdasmen Nomor 1 Tahun 2026 — Standar Proses', locator: 'Pasal 4–8: tujuan, langkah pembelajaran dan penilaian/asesmen; Pasal 9–12: pelaksanaan pembelajaran.', url: 'https://peraturan.go.id/files/Permendikdasmen-no-1-tahun-2026.pdf'},
  {title: 'KMA Nomor 1503 Tahun 2025 — perubahan pedoman implementasi kurikulum madrasah', locator: 'Diktum KETUJUH: KMA 450/2024 tetap berlaku sepanjang tidak bertentangan; Lampiran II: konteks fase dan pengembangan kurikulum madrasah.', url: 'https://jdih.kemenag.go.id/yzxkthpo/regulation/keputusan-menteri-agama-1503-2025_260409.pdf'},
  {title: 'Permendikbudristek Nomor 21 Tahun 2022 — Standar Penilaian', locator: 'Pasal 9–12: fungsi formatif dan sumatif serta mekanisme penilaian.', url: 'https://peraturan.go.id/files/bn460-2022.pdf'},
]);
export const legalNote = 'Disusun berdasarkan bagian sumber primer yang ditelaah proyek pada 7 Desember 2026. Status perubahan/pencabutan terkini belum diverifikasi menyeluruh. Periksa kembali sumber resmi, CP yang berlaku dan Kurikulum Operasional Madrasah (KOM) sebelum digunakan. Format ini adaptif; tidak ada klaim format nasional wajib atau pengesahan.';
const blank = '................................................................................';
const section = (title, prompts) => [title, ...prompts.flatMap(prompt => [prompt, blank])];
export function templateLines(grade, format) {
  const g = grades.find(item => item.grade === grade);
  if (!g || !Object.hasOwn(formats, format)) throw new Error('Pilihan kelas atau format tidak valid.');
  return [
    formats[format].toLocaleUpperCase('id-ID'), `KELAS ${g.roman} MI · FASE ${g.phase}`,
    'TEMPLATE KOSONG · DRAF UNTUK DISESUAIKAN GURU',
    ...section('A. IDENTITAS DAN KONTEKS', ['Madrasah: MI Muhammadiyah Redisari / sesuaikan', 'Nama guru:', 'Tahun ajaran / semester:', `Kelas / fase: ${g.roman} / ${g.phase} · Rombel:`, 'Mata pelajaran / topik:', 'Tanggal / pertemuan:', 'Alokasi waktu: … JP × … menit; sesuaikan jadwal dan ketentuan madrasah', 'Rujukan CP: nomor dokumen, fase, elemen dan halaman; salin bagian relevan dari sumber resmi', 'Kaitan dengan ATP / tujuan sebelumnya:']),
    `Panduan kelas ${g.roman} (saran pedagogis): ${g.guidance}`,
    'CP adalah capaian akhir fase; pembagian tujuan per kelas disesuaikan ATP dan KOM. Tidak ada CP atau alokasi JP otomatis dalam template ini.',
    ...section('B. TUJUAN PEMBELAJARAN — KOMPONEN MINIMUM', ['Tujuan: setelah pembelajaran, murid mampu … melalui … dengan bukti …', 'Lingkup materi / kompetensi yang dituju:']),
    ...section('C. LANGKAH PEMBELAJARAN — KOMPONEN MINIMUM', [
      'Pendahuluan (… menit): bangun suasana aman, hubungkan pengetahuan awal, sampaikan tujuan dan cek kesiapan belajar.',
      'Inti — memahami (… menit): pengalaman / pertanyaan pemantik, aktivitas murid, fasilitasi guru dan bukti pemahaman.',
      'Inti — mengaplikasi (… menit): tugas kontekstual / praktik, bantuan yang dibutuhkan dan bukti penerapan.',
      'Inti — merefleksi (… menit): murid menjelaskan pemahaman, kesulitan dan strategi perbaikan.',
      'Penutup (… menit): simpulan bersama, umpan balik dan tindak lanjut. Periksa jumlah menit sesuai alokasi waktu.',
    ]),
    ...section('D. PENILAIAN / ASESMEN — KOMPONEN MINIMUM', [
      'Tujuan yang dinilai dan bukti ketercapaian yang dapat diamati:',
      'Fungsi asesmen (pilih sesuai kebutuhan): formatif / sumatif; sumatif tidak wajib pada setiap pertemuan.',
      'Teknik dan instrumen: observasi / lisan / tertulis / unjuk kerja / produk; lampirkan pertanyaan, tugas atau rubrik yang digunakan.',
      'Kriteria ketercapaian / deskriptor kualitas bukti; hindari ambang angka otomatis tanpa dasar:',
      'Waktu pengumpulan bukti, cara memberi umpan balik dan penyesuaian akses asesmen:',
      'Tindak lanjut yang direncanakan: dukungan / pembelajaran ulang / pengayaan berdasarkan bukti:',
    ]),
    ...section('E. DUKUNGAN PELAKSANAAN — DISESUAIKAN KEBUTUHAN', ['Karakteristik dan kesiapan kelas secara agregat; kebutuhan bantuan dan aksesibilitas:', 'Media, alat, bahan dan sumber belajar (judul / halaman / tautan); alternatif luring:', 'Penyesuaian kegiatan, bahasa, waktu atau bentuk respons untuk kebutuhan belajar yang berbeda:']),
    ...(format === 'pengembangan' ? [
      ...section('F. PENGEMBANGAN MODUL — PILIH YANG RELEVAN', ['Pemahaman bermakna dan pertanyaan pemantik:', 'Praktik pedagogis / model pembelajaran dan alasan pemilihannya:', 'Kemitraan, lingkungan belajar serta penggunaan teknologi bila mendukung tujuan:', 'Dimensi profil lulusan yang relevan dan perilaku yang dapat diamati (tidak harus seluruh dimensi):', 'Integrasi nilai KBC: nilai yang relevan, keteladanan dan aktivitas nyata; tidak menggantikan CP. Verifikasi pedoman final pada penerbit.', 'Lampiran sesuai kebutuhan: bahan ajar / LKPD / instrumen / rubrik; judul, petunjuk dan sumber:']),
    ] : []),
    ...section(`${format === 'pengembangan' ? 'G' : 'F'}. REFLEKSI SETELAH PELAKSANAAN — ISI KEMUDIAN`, ['Tanggal pelaksanaan aktual:', 'Bukti dan temuan pembelajaran agregat:', 'Perbedaan antara rencana dan pelaksanaan; kendala:', 'Perbaikan dan tindak lanjut berikutnya:']),
    'Bagian refleksi tetap kosong sebelum pembelajaran terlaksana. Jangan masukkan nama, NISN atau nilai individual murid pada salinan digital ini.',
    'CATATAN PENGGUNAAN DAN RUJUKAN', legalNote,
    'Tujuan, langkah dan asesmen merupakan komponen minimum yang dirujuk. Identitas, dukungan, rincian pengembangan dan susunan halaman adalah bantuan penggunaan; bukan seluruhnya persyaratan format nasional.',
    'Nomor/tahun final pedoman KBC belum dipastikan karena konflik identitas pada sumber proyek; tidak dijadikan dasar kewajiban kolom tertentu.',
    ...sources.flatMap(source => [source.title, source.locator, source.url]),
    'Disusun di: ………………………… · Tanggal: …………………………',
    'Guru: …………………………',
    'Ruang pemeriksaan kepala madrasah bila diperlukan kebijakan lokal: …………………………',
    'Nama dan tanda tangan hanya diisi oleh pihak terkait; template tidak menyatakan sudah diperiksa atau disahkan.',
  ];
}
export function templateDocx(grade, format) {
  const paragraphs = templateLines(grade, format).map(line => `<w:p><w:r><w:t xml:space="preserve">${xml(line)}</w:t></w:r></w:p>`).join('');
  return zipStore({
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`,
  });
}
