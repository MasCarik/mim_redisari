/* Standalone version-1 contract. No network, persistence, legal status, or legacy conversion.
 * Descriptor guidance is editorial; only source IDs/locators refer to the existing registry.
 * Numeric cells are decimal STRINGS, never JS numbers. Print-only tables store [] only.
 * Archived payloads are self-contained identity snapshots, not live profile references.
 */
const freeze = value => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};
const text = (key, label, extra = {}) => ({key, label, type: 'text', maxLength: 200, ...extra});
const long = (key, label, extra = {}) => text(key, label, {type: 'long', maxLength: 8000, ...extra});
const number = (key, label, extra = {}) => text(key, label, {
  type: 'number', maxLength: 16, min: 0, max: 100000, integer: true, ...extra,
});
const table = (key, label, columns, extra = {}) => ({key, label, columns, maxRows: 60, ...extra});
const sum = (...keys) => ({operation: 'sum', keys});
const difference = (...keys) => ({operation: 'difference', keys});
const total = (key, label, computed) => number(key, label, {max: 1000000, computed, readOnly: true});
const ref = (id, locator) => ({id, locator});
const processSource = ref('proses', 'Pasal 4–8, halaman PDF 3–4');
const assessmentSource = ref('penilaian', 'Pasal 9–12, halaman PDF 5–7');
const reflectionSource = ref('proses', 'Pasal 15–19, halaman PDF 6–8');
const curriculumSource = ref('kma1503', 'Lampiran II, halaman PDF 18, 22–23; penutup halaman 72');
const inclusiveSource = ref('ban-instrument', 'Lampiran II butir 1–4, halaman PDF 6');

export const profileFields = freeze([
  text('name', 'Nama guru'), text('number', 'NIP / NUPTK guru (opsional)', {maxLength: 64}),
  text('school', 'Nama madrasah', {default: 'MI Muhammadiyah Redisari'}),
  text('nsm', 'NSM (opsional)', {maxLength: 64}), text('npsn', 'NPSN (opsional)', {maxLength: 64}),
  text('address', 'Alamat madrasah', {maxLength: 500}), text('head', 'Nama kepala madrasah'),
  text('headNumber', 'NIP kepala madrasah (opsional)', {maxLength: 64}), text('place', 'Tempat penandatanganan'),
]);
export const identityFields = freeze([
  ...profileFields,
  text('year', 'Tahun ajaran', {maxLength: 32}), text('semester', 'Semester', {maxLength: 32}),
  text('grade', 'Kelas', {maxLength: 1, default: '1', options: ['1', '2', '3', '4', '5', '6']}),
  text('phase', 'Fase (turunan kelas)', {maxLength: 1, readOnly: true, options: ['A', 'B', 'C']}),
  text('subject', 'Mata pelajaran (sesuai penugasan)'), text('group', 'Rombel'),
  text('label', 'Label penugasan'), text('date', 'Tanggal dokumen', {maxLength: 32}),
]);

export const gradeGuidance = freeze([
  {grade: '1', phase: 'A', help: 'Gunakan benda konkret, instruksi lisan satu langkah, gambar dan demonstrasi. Amati kesiapan awal secara agregat; beri jeda dan bantuan membaca.'},
  {grade: '2', phase: 'A', help: 'Jembatani benda konkret ke gambar dan kalimat pendek. Latih rutinitas mandiri bertahap; cek pemahaman lisan sebelum tugas tertulis.'},
  {grade: '3', phase: 'B', help: 'Bangun hubungan konkret dengan representasi dan bacaan pendek. Pecah tugas beberapa tahap; kelompok fleksibel berdasarkan kebutuhan, tanpa label individu.'},
  {grade: '4', phase: 'B', help: 'Gunakan tabel sederhana, perbandingan dan penjelasan alasan. Kurangi bantuan bertahap; cek bukti pemahaman melalui diskusi dan karya kelompok.'},
  {grade: '5', phase: 'C', help: 'Latih pemecahan masalah kontekstual, pemilihan bukti dan pembagian peran. Sediakan penyangga bacaan; gunakan rubrik untuk umpan balik dan revisi.'},
  {grade: '6', phase: 'C', help: 'Utamakan sintesis, argumen berbukti dan refleksi kemandirian menuju jenjang berikutnya. Atur proyek bertahap dan evaluasi strategi, bukan pemeringkatan murid.'},
]);
export const subjectApplicability = freeze([
  {id: 'quran-hadis', label: 'Al-Qur’an Hadis', grades: [1, 2, 3, 4, 5, 6]},
  {id: 'akidah-akhlak', label: 'Akidah Akhlak', grades: [1, 2, 3, 4, 5, 6]},
  {id: 'fikih', label: 'Fikih', grades: [1, 2, 3, 4, 5, 6]},
  {id: 'ski', label: 'Sejarah Kebudayaan Islam', grades: [3, 4, 5, 6]},
  {id: 'bahasa-arab', label: 'Bahasa Arab', grades: [1, 2, 3, 4, 5, 6]},
  {id: 'pancasila', label: 'Pendidikan Pancasila', grades: [1, 2, 3, 4, 5, 6]},
  {id: 'bahasa-indonesia', label: 'Bahasa Indonesia', grades: [1, 2, 3, 4, 5, 6]},
  {id: 'matematika', label: 'Matematika', grades: [1, 2, 3, 4, 5, 6]},
  {id: 'ipas', label: 'IPAS', grades: [3, 4, 5, 6]},
  {id: 'pjok', label: 'PJOK', grades: [1, 2, 3, 4, 5, 6]},
  {id: 'seni', label: 'Seni dan budaya (pilih cabang sesuai KOM)', grades: [1, 2, 3, 4, 5, 6]},
  {id: 'bahasa-inggris', label: 'Bahasa Inggris (sesuai implementasi madrasah)', grades: [1, 2, 3, 4, 5, 6], optional: true},
  {id: 'mulok', label: 'Muatan lokal (isi manual sesuai kebijakan setempat)', grades: [1, 2, 3, 4, 5, 6], optional: true, manual: true},
  {id: 'ismuba', label: 'ISMUBA / Kemuhammadiyahan (opsional, isi manual)', grades: [1, 2, 3, 4, 5, 6], optional: true, manual: true},
]);
const commonHelp = 'Format adaptif, bukan format nasional universal wajib atau bukti kepatuhan. Semua isian isi tetap kosong sampai diisi guru; tidak membuktikan kegiatan. Hanya informasi agregat, tanpa nama, nomor induk, kontak atau nilai per murid. CP, KOM dan ISMUBA harus diperiksa dan diisi manual dari sumber yang benar; tidak ada CP bawaan. KBC adalah integrasi nilai, bukan pengganti CP; nomor/tahun final pedoman KBC masih berkonflik. Sumber ditelaah parsial, bukan jaminan status hukum terkini. Akreditasi BAN-PDM bukan PKKM; instrumen PKKM belum terverifikasi. Identitas guru/kepala diisi sendiri, bukan pengesahan atau tanda tangan.';
const make = (id, kind, title, help, fields, tables, sources = [processSource], roles = ['guru-kelas', 'guru-mapel'], level = 'pembelajaran') => ({
  id, version: 1, kind, title, grades: [1, 2, 3, 4, 5, 6], roles, level, sources,
  help: `${help} ${commonHelp}`, gradeGuidance, subjectApplicability, fields, tables,
});

export const catalogue = freeze([
  make('prota', 'perencanaan', 'Program tahunan', 'Petakan unit per semester dari kalender dan CP terverifikasi; jumlah JP hanyalah alokasi rencana, bukan jam terlaksana.',
    [long('basis', 'Dasar penetapan alokasi dan prioritas tahunan'), long('adjustment', 'Penyesuaian kalender / kebutuhan kelas')],
    [table('units', 'Unit tahunan', [text('unit', 'Unit / lingkup'), long('objective', 'Tujuan ringkas'), number('semester1', 'JP semester 1'), number('semester2', 'JP semester 2'), total('total', 'Total JP', sum('semester1', 'semester2'))])], [curriculumSource, processSource]),
  make('prosem', 'perencanaan', 'Program semester', 'Jabarkan program tahunan menjadi rentang minggu, asesmen dan cadangan; sesuaikan hari efektif setempat.',
    [text('period', 'Rentang semester'), long('reserve', 'Strategi minggu cadangan')],
    [table('schedule', 'Sebaran semester', [text('week', 'Minggu / rentang tanggal'), text('unit', 'Unit'), long('objective', 'Tujuan'), number('hours', 'JP rencana'), text('assessment', 'Titik asesmen')])]),
  make('kalender', 'perencanaan', 'Kalender kegiatan kelas', 'Isi tanggal berdasarkan kalender madrasah yang telah diperiksa, bukan tanggal otomatis. Pisahkan rencana dari perubahan aktual.',
    [text('calendarSource', 'Rujukan kalender lokal'), long('coordination', 'Koordinasi kegiatan lintas mapel')],
    [table('events', 'Agenda kelas', [text('date', 'Tanggal / rentang'), text('activity', 'Kegiatan'), text('category', 'Pembelajaran / libur / agenda'), text('impact', 'Dampak pada pembelajaran'), text('revision', 'Perubahan')])], [curriculumSource]),
  make('minggu-efektif', 'perencanaan', 'Analisis minggu dan hari efektif', 'Hitung hari kalender belajar dikurangi hari tidak efektif. Masukkan nol secara eksplisit bila tidak ada pengurangan; jangan hitung libur dua kali.',
    [text('calendarSource', 'Rujukan kalender'), number('weeklyHours', 'JP per minggu'), long('assumptions', 'Asumsi konversi hari / minggu / JP')],
    [table('months', 'Hari efektif per bulan', [text('month', 'Bulan'), number('scheduled', 'Hari terjadwal'), number('excluded', 'Hari tidak efektif'), total('effective', 'Hari efektif', difference('scheduled', 'excluded'))])], [curriculumSource]),
  make('pemetaan-cp', 'perencanaan', 'Pemetaan CP ke tujuan pembelajaran', 'Salin bagian relevan CP dari dokumen terverifikasi beserta lokator. Bedakan kompetensi akhir fase dengan tujuan operasional; jangan mengarang CP kelas.',
    [long('context', 'Konteks kesiapan dan sumber daya'), text('cpSource', 'Dokumen CP dan lokator (manual)')],
    [table('mapping', 'Pemetaan kompetensi', [text('element', 'Elemen'), long('cp', 'CP terverifikasi (manual)'), long('objective', 'Tujuan pembelajaran'), text('evidence', 'Bukti ketercapaian'), text('scope', 'Lingkup materi')])], [curriculumSource, ref('isi', 'Lampiran II A–B, halaman PDF 10–16')]),
  make('atp', 'perencanaan', 'Alur tujuan pembelajaran', 'Urutkan tujuan berdasarkan prasyarat dan konteks fase. Urutan ini keputusan pedagogis lokal, bukan CP resmi baru.',
    [long('rationale', 'Alasan urutan dan prasyarat'), long('transition', 'Jembatan antartujuan / antarkelas')],
    [table('sequence', 'Urutan tujuan', [number('order', 'Urutan'), text('code', 'Kode tujuan lokal'), long('objective', 'Tujuan'), text('prerequisite', 'Prasyarat'), number('hours', 'JP alokasi')])], [curriculumSource, processSource]),
  make('modul-ajar', 'perencanaan', 'Modul ajar adaptif', 'Selaraskan tujuan, langkah dan asesmen. Susun pengalaman memahami, mengaplikasi dan merefleksi serta bantuan akses; bukan kewajiban semua lampiran setiap pertemuan.',
    [long('cp', 'CP / lokator terverifikasi (manual)'), long('objectives', 'Tujuan'), long('readiness', 'Kesiapan kelas secara agregat'), long('assessment', 'Asesmen dan kriteria'), long('access', 'Diferensiasi dan aksesibilitas'), long('kbc', 'Integrasi nilai KBC yang relevan')],
    [table('activities', 'Alur pembelajaran', [text('stage', 'Tahap'), long('teacher', 'Fasilitasi guru'), long('learner', 'Aktivitas belajar'), number('minutes', 'Menit'), text('evidence', 'Bukti belajar')])], [processSource, inclusiveSource, ref('kbc', 'Lampiran BAB I B–D, halaman PDF 5–6 (identitas tahun berkonflik)')]),
  make('rpp-ringkas', 'perencanaan', 'Rencana pembelajaran ringkas', 'Gunakan untuk satu pertemuan; minimal tujuan, langkah dan asesmen tetap selaras. Catatan aktual disimpan terpisah di jurnal.',
    [text('topic', 'Topik'), number('duration', 'Durasi menit'), long('objectives', 'Tujuan'), long('steps', 'Langkah pembelajaran'), long('assessment', 'Asesmen'), long('resources', 'Sumber dan alat')], []),
  make('bahan-ajar', 'perencanaan', 'Kerangka bahan ajar', 'Bangun penjelasan, contoh dan latihan yang dapat diakses. Cantumkan sumber serta izin penggunaan; jangan menyalin buku tanpa hak.',
    [long('objectives', 'Tujuan penggunaan'), long('concepts', 'Konsep kunci'), long('explanation', 'Penjelasan inti'), long('glossary', 'Kosakata dan dukungan bahasa')],
    [table('sections', 'Bagian bahan ajar', [text('heading', 'Bagian'), long('content', 'Isi / contoh'), long('exercise', 'Latihan'), text('source', 'Sumber / izin')])]),
  make('lkpd', 'perencanaan', 'Lembar kerja peserta didik kosong', 'Susun petunjuk dan ruang jawaban kosong; jawaban dan identitas murid hanya pada salinan kertas, tidak dimasukkan ke portal.',
    [long('objectives', 'Tujuan kegiatan'), long('instructions', 'Petunjuk dan keselamatan'), long('materials', 'Alat / bahan'), long('reflectionPrompt', 'Pertanyaan refleksi')],
    [table('tasks', 'Tugas tanpa jawaban murid', [text('step', 'Langkah'), long('prompt', 'Perintah / pertanyaan'), text('responseFormat', 'Bentuk ruang jawaban'), text('support', 'Bantuan')])]),
  make('media', 'perencanaan', 'Rencana media dan sumber belajar', 'Pilih media berdasarkan tujuan, akses, keselamatan dan hak penggunaan. Siapkan alternatif luring, bukan tautan wajib atau jaminan lisensi.',
    [long('need', 'Kebutuhan belajar'), long('offline', 'Alternatif luring'), long('safety', 'Keamanan dan aksesibilitas')],
    [table('resources', 'Inventaris media pembelajaran', [text('medium', 'Media'), text('purpose', 'Fungsi'), text('source', 'Sumber'), text('permission', 'Izin / lisensi yang diperiksa'), text('access', 'Cara akses')])]),
  make('kisi-kisi', 'asesmen', 'Kisi-kisi asesmen', 'Tentukan tujuan, indikator dan bentuk bukti sebelum menyusun butir. Pilih formatif atau sumatif sesuai fungsi, bukan wajib bersamaan.',
    [text('purpose', 'Fungsi asesmen'), long('coverage', 'Cakupan tujuan'), long('access', 'Penyesuaian akses instrumen')],
    [table('blueprint', 'Peta instrumen', [text('objective', 'Tujuan'), long('indicator', 'Indikator bukti'), text('form', 'Bentuk'), text('item', 'Nomor / kode butir'), number('weight', 'Bobot', {integer: false})])], [assessmentSource]),
  make('bank-soal', 'asesmen', 'Kartu soal dan pedoman jawaban', 'Tuliskan soal orisinal atau dengan izin, kunci dan alasan penskoran. Tidak merekam jawaban atau nilai individual.',
    [text('purpose', 'Fungsi dan konteks penggunaan'), long('review', 'Catatan telaah keterbacaan / bias')],
    [table('items', 'Butir instrumen', [text('code', 'Kode'), text('objective', 'Tujuan'), long('question', 'Soal / tugas'), long('answer', 'Pedoman jawaban'), long('scoring', 'Pedoman penskoran'), number('maximum', 'Skor maksimum', {integer: false})])], [assessmentSource]),
  make('rubrik', 'asesmen', 'Rubrik kinerja / produk', 'Deskripsikan mutu bukti yang dapat diamati, bukan label kepribadian murid. Gunakan untuk umpan balik, tanpa entri penilaian individu.',
    [long('task', 'Tugas / produk'), long('usage', 'Cara memakai rubrik dan memberi umpan balik')],
    [table('criteria', 'Kriteria dan deskriptor', [text('criterion', 'Kriteria'), long('starting', 'Mulai berkembang'), long('developing', 'Berkembang'), long('proficient', 'Cakap'), long('advanced', 'Mahir')])], [assessmentSource]),
  make('kktp', 'asesmen', 'Kriteria ketercapaian tujuan pembelajaran', 'Tetapkan bukti dan kriteria secara profesional sesuai tujuan; bukan ambang angka universal otomatis. Verifikasi kebijakan madrasah.',
    [long('basis', 'Dasar pertimbangan kriteria'), long('decision', 'Cara mengambil keputusan dan memberi umpan balik')],
    [table('targets', 'Kriteria per tujuan', [text('objective', 'Tujuan'), long('evidence', 'Bukti'), long('criterion', 'Kriteria ketercapaian'), text('method', 'Cara menilai'), long('response', 'Tindak lanjut')])], [assessmentSource]),
  make('analisis-asesmen', 'asesmen', 'Analisis hasil asesmen agregat', 'Catat jumlah kelompok tanpa identitas atau nilai individu. Tiap baris satu tujuan; total adalah jumlah kategori saling lepas, bukan jumlah murid unik lintas tujuan.',
    [text('instrument', 'Instrumen / periode'), long('limitations', 'Keterbatasan data agregat'), long('findings', 'Temuan dan keputusan pembelajaran')],
    [table('results', 'Distribusi agregat', [text('objective', 'Tujuan'), number('support', 'Perlu dukungan'), number('developing', 'Sedang berkembang'), number('achieved', 'Tercapai'), total('total', 'Total kelompok', sum('support', 'developing', 'achieved')), long('followup', 'Tindak lanjut')])], [assessmentSource]),
  make('remedial', 'refleksi', 'Rencana dan evaluasi remedial agregat', 'Tentukan kesulitan kelompok, bantuan berbeda dan cek ulang tujuan; bukan sekadar mengulang soal. Jangan menulis daftar peserta.',
    [long('difficulty', 'Kesulitan agregat'), long('success', 'Kriteria keberhasilan bantuan')],
    [table('interventions', 'Siklus bantuan', [text('objective', 'Tujuan'), long('strategy', 'Strategi bantuan'), text('schedule', 'Jadwal'), number('count', 'Jumlah peserta agregat'), long('recheck', 'Bukti cek ulang agregat'), long('next', 'Langkah berikut')])], [assessmentSource, processSource]),
  make('pengayaan', 'refleksi', 'Program pengayaan agregat', 'Perdalam atau perluas pemahaman dengan tantangan bermakna, bukan sekadar menambah jumlah soal atau memberi label murid.',
    [long('readiness', 'Dasar kesiapan kelompok'), long('challenge', 'Tantangan perluasan'), long('resources', 'Sumber dan dukungan')],
    [table('projects', 'Kegiatan pengayaan', [text('objective', 'Tujuan'), long('activity', 'Kegiatan'), text('product', 'Produk / bukti'), text('schedule', 'Waktu'), long('feedback', 'Umpan balik agregat')])], [assessmentSource]),
  make('jurnal-mengajar', 'jurnal', 'Jurnal pelaksanaan mengajar', 'Isi hanya pelaksanaan yang benar-benar terjadi. Bedakan rencana dengan aktual, hambatan dan tindak lanjut tanpa merekayasa bukti.',
    [text('period', 'Periode pencatatan'), long('summary', 'Ringkasan pelaksanaan agregat')],
    [table('sessions', 'Catatan pertemuan', [text('date', 'Tanggal'), text('topic', 'Topik / tujuan'), long('actual', 'Kegiatan aktual'), long('evidence', 'Bukti belajar agregat'), long('obstacle', 'Hambatan'), long('followup', 'Tindak lanjut')])], [processSource, reflectionSource]),
  make('absensi-kosong', 'jurnal', 'Lembar absensi kosong (cetak saja)', 'Cetak lembar kosong, isi dan kelola secara offline sesuai kebijakan madrasah. Tidak ada input, impor atau penyimpanan identitas / kehadiran individu di portal.',
    [text('period', 'Periode lembar cetak'), long('legend', 'Petunjuk simbol pada lembar kertas')],
    [table('attendance', 'Absensi kertas kosong', [text('name', 'Nama murid (kertas saja)'), text('dates', 'Tanggal / tanda hadir'), text('notes', 'Keterangan (kertas saja)')], {printOnly: true, blankRows: 30})], [curriculumSource], ['guru-kelas', 'wali-kelas'], 'administrasi-kelas'),
  make('nilai-kosong', 'asesmen', 'Daftar nilai kosong (cetak saja)', 'Portal hanya menyiapkan lembar kosong. Nama dan nilai individual tidak boleh diketik, diimpor atau disimpan dalam payload; pengisian hanya offline.',
    [text('period', 'Periode penilaian'), text('instrument', 'Nama instrumen pada lembar')],
    [table('grades', 'Daftar nilai kertas kosong', [text('name', 'Nama murid (kertas saja)'), text('assessment', 'Asesmen'), text('score', 'Nilai (kertas saja)'), text('followup', 'Tindak lanjut (kertas saja)')], {printOnly: true, blankRows: 30})], [assessmentSource]),
  make('kontak-kosong', 'jurnal', 'Buku kontak wali kosong (cetak saja)', 'Kontak anak/wali hanya pada kertas terkelola aman; tidak ada input nomor telepon, alamat rumah atau nama wali di portal. Jangan mengunggah salinan terisi.',
    [text('period', 'Periode buku kontak'), long('handling', 'Petunjuk pengelolaan aman dokumen offline')],
    [table('contacts', 'Kontak kertas kosong', [text('student', 'Nama murid (kertas saja)'), text('guardian', 'Nama wali (kertas saja)'), text('phone', 'Kontak wali (kertas saja)'), text('address', 'Alamat (kertas saja)')], {printOnly: true, blankRows: 30})], [inclusiveSource], ['wali-kelas', 'guru-kelas'], 'administrasi-kelas'),
  make('program-wali', 'perencanaan', 'Program wali kelas dan kemitraan', 'Rencanakan pembiasaan, lingkungan aman serta komunikasi umum kepada wali tanpa mengungkap kasus atau kontak keluarga.',
    [long('needs', 'Kebutuhan kelas agregat'), long('culture', 'Pembiasaan dan iklim kelas'), long('partnership', 'Pola kemitraan tanpa data keluarga')],
    [table('programs', 'Program kelas', [text('goal', 'Sasaran'), long('activity', 'Kegiatan'), text('schedule', 'Jadwal'), text('role', 'Peran penanggung jawab'), text('indicator', 'Indikator'), long('evaluation', 'Evaluasi agregat')])], [inclusiveSource, ref('kbc', 'Diktum KESATU–KEEMPAT, halaman PDF 2; BAB I, halaman 5–6')], ['wali-kelas', 'guru-kelas'], 'administrasi-kelas'),
  make('refleksi-guru', 'refleksi', 'Refleksi dan tindak lanjut guru', 'Bedakan pengamatan, interpretasi dan keputusan. Refleksi proses pendidik bukan skor asesmen murid, PKKM atau persetujuan atasan.',
    [long('experience', 'Pengalaman nyata'), long('evidence', 'Bukti / keterbatasan'), long('interpretation', 'Interpretasi guru'), long('alternative', 'Alternatif perbaikan')],
    [table('actions', 'Rencana perbaikan', [text('priority', 'Prioritas'), long('action', 'Tindakan'), text('deadline', 'Target waktu'), text('indicator', 'Indikator perbaikan'), long('review', 'Hasil tinjauan aktual')])], [reflectionSource]),
  make('supervisi', 'refleksi', 'Persiapan dan tindak lanjut supervisi pembelajaran', 'Catat fokus observasi dan umpan balik yang benar-benar diterima tanpa mengklaim approval. Bukan instrumen resmi penskoran PKKM.',
    [long('focus', 'Fokus observasi proses'), long('context', 'Konteks dan kebutuhan dukungan'), long('feedback', 'Umpan balik aktual (tanpa data murid)')],
    [table('observation', 'Catatan proses dan perbaikan', [text('aspect', 'Aspek'), long('observed', 'Fakta teramati'), long('interpretation', 'Interpretasi terpisah'), long('action', 'Perbaikan disepakati'), text('reviewDate', 'Waktu tinjau ulang')])], [reflectionSource], ['guru-kelas', 'guru-mapel', 'wali-kelas'], 'pengembangan-profesi'),
  make('indeks-bukti', 'refleksi', 'Indeks bukti pembelajaran dan pengembangan profesi', 'Indeks hanya menunjuk bukti nyata yang dikelola aman; jangan mengisi tautan berisi token/data murid. Tidak mengubah indeks menjadi skor akreditasi, kepatuhan atau PKKM.',
    [text('period', 'Periode indeks'), long('scope', 'Ruang lingkup dan batas bukti'), long('improvement', 'Kebutuhan pengembangan profesi')],
    [table('evidence', 'Indeks tanpa unggahan data murid', [text('practice', 'Praktik yang ditinjau'), text('document', 'Judul bukti'), text('locator', 'Lokator internal nonrahasia'), text('date', 'Tanggal aktual'), long('limitations', 'Batas bukti'), long('next', 'Tindak lanjut')])], [ref('ban-instrument', 'Lampiran II butir 5–14, halaman PDF 6–7'), reflectionSource], ['guru-kelas', 'guru-mapel', 'wali-kelas'], 'pengembangan-profesi'),
]);
// Alias for consumers using the shorter English spelling; both are JSON arrays.
export const catalog = catalogue;

const fail = path => { throw new Error(`validation: ${path}`); };
const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
function objectKeys(value, allowed, path, exact = true) {
  if (!plain(value)) fail(path);
  const keys = Reflect.ownKeys(value);
  if (keys.some(key => typeof key !== 'string' || !allowed.includes(key))
      || (exact && keys.length !== allowed.length)) fail(path);
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor.enumerable || !('value' in descriptor)) fail(`${path}.${key}`);
  }
}
function cell(value, descriptor, path) {
  if (typeof value !== 'string' || [...value].length > descriptor.maxLength
      || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value)
      || /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(value)) fail(path);
  if (descriptor.type === 'number' && value !== '') {
    const pattern = descriptor.integer ? /^(0|[1-9]\d*)$/ : /^(0|[1-9]\d*)(\.\d{1,2})?$/;
    if (!pattern.test(value) || Number(value) < descriptor.min || Number(value) > descriptor.max) fail(path);
  }
  if (descriptor.options && !descriptor.options.includes(value)) fail(path);
}
function arrayRows(rows, descriptor, path) {
  if (!Array.isArray(rows) || Object.getPrototypeOf(rows) !== Array.prototype
      || rows.length > descriptor.maxRows || (descriptor.printOnly && rows.length !== 0)) fail(path);
  // Reject sparse arrays, accessors and extra/symbol properties, even if JSON would omit them.
  if (Reflect.ownKeys(rows).length !== rows.length + 1) fail(path);
  for (let i = 0; i < rows.length; i++) {
    const own = Object.getOwnPropertyDescriptor(rows, String(i));
    if (!own || !own.enumerable || !('value' in own)) fail(path);
    objectKeys(own.value, descriptor.columns.map(c => c.key), `${path}.${i}`);
    for (const column of descriptor.columns) cell(own.value[column.key], column, `${path}.${i}.${column.key}`);
  }
}
function computedValue(row, descriptor) {
  const {keys, operation} = descriptor.computed;
  if (keys.some(key => row[key] === '')) return '';
  // Work in hundredths so decimal extensions do not accumulate binary rounding errors.
  const units = keys.map(key => Math.round(Number(row[key]) * 100));
  const result = operation === 'difference' ? units[0] - units.slice(1).reduce((a, b) => a + b, 0)
    : units.reduce((a, b) => a + b, 0);
  if (result < 0) fail(`computed.${descriptor.key}`);
  return String(result / 100);
}
function descriptorFor(id) {
  const descriptor = catalogue.find(item => item.id === id);
  if (!descriptor) fail('template_id');
  return descriptor;
}
function validatePayload(payload, checkComputed) {
  objectKeys(payload, ['kind', 'title', 'template_id', 'template_version', 'identity', 'values', 'tables'], 'payload');
  const descriptor = descriptorFor(payload.template_id);
  if (payload.template_version !== 1 || payload.kind !== descriptor.kind) fail('template_version/kind');
  cell(payload.title, text('title', 'Judul'), 'title');
  if (!payload.title.trim()) fail('title');
  objectKeys(payload.identity, identityFields.map(f => f.key), 'identity');
  for (const field of identityFields) cell(payload.identity[field.key], field, `identity.${field.key}`);
  if (payload.identity.phase !== gradeGuidance.find(g => g.grade === payload.identity.grade)?.phase) fail('identity.phase');
  objectKeys(payload.values, descriptor.fields.map(f => f.key), 'values');
  for (const field of descriptor.fields) cell(payload.values[field.key], field, `values.${field.key}`);
  objectKeys(payload.tables, descriptor.tables.map(t => t.key), 'tables');
  for (const t of descriptor.tables) {
    arrayRows(payload.tables[t.key], t, `tables.${t.key}`);
    if (checkComputed) for (const row of payload.tables[t.key]) for (const c of t.columns) {
      if (c.computed && row[c.key] !== computedValue(row, c)) fail(`tables.${t.key}.${c.key}`);
    }
  }
  if (new TextEncoder().encode(JSON.stringify(payload)).length > 65536) fail('bytes');
  return payload;
}
/** Strict, non-mutating validation. Returns the SAME payload; throws Error on failure. */
export function validateTemplate(payload) { return validatePayload(payload, true); }

/** Explicit non-mutating calculation. Missing operands => blank total; no invented zeroes. */
export function computeTotals(payload) {
  validatePayload(payload, false);
  const copy = JSON.parse(JSON.stringify(payload));
  for (const t of descriptorFor(copy.template_id).tables) for (const row of copy.tables[t.key]) {
    for (const column of t.columns) if (column.computed) row[column.key] = computedValue(row, column);
  }
  return validateTemplate(copy);
}

/** Partial profile/assignment PAYLOADS only, not database row wrappers. No coercion.
 * profile defaults < explicit profile overrides (including empty strings).
 * assignment grade defaults to 1; phase is always derived, never accepted as input.
 * assignment profile_id is a legacy locator: validated then deliberately not copied.
 * For archive rendering use payload.identity, never call this with a newer profile.
 */
export function createTemplate(id, assignmentPayload = {}, profilePayload = {}) {
  const descriptor = descriptorFor(id);
  const assignmentKeys = ['profile_id', 'year', 'semester', 'grade', 'subject', 'group', 'label'];
  objectKeys(assignmentPayload, assignmentKeys, 'assignment', false);
  objectKeys(profilePayload, profileFields.map(f => f.key), 'profile', false);
  for (const [key, value] of Object.entries(profilePayload)) cell(value, profileFields.find(f => f.key === key), `profile.${key}`);
  for (const [key, value] of Object.entries(assignmentPayload)) {
    cell(value, key === 'profile_id' ? text(key, key, {maxLength: 36}) : identityFields.find(f => f.key === key), `assignment.${key}`);
  }
  const identity = Object.fromEntries(identityFields.map(f => [f.key, f.default ?? '']));
  Object.assign(identity, profilePayload);
  for (const key of assignmentKeys) if (key !== 'profile_id' && Object.hasOwn(assignmentPayload, key)) identity[key] = assignmentPayload[key];
  identity.phase = gradeGuidance.find(g => g.grade === identity.grade)?.phase ?? '';
  return validateTemplate({
    kind: descriptor.kind, title: descriptor.title, template_id: descriptor.id, template_version: 1, identity,
    values: Object.fromEntries(descriptor.fields.map(f => [f.key, ''])),
    tables: Object.fromEntries(descriptor.tables.map(t => [t.key, []])),
  });
}
