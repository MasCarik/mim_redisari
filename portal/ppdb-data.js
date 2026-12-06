/* Pure helpers: no storage, network, or private data persistence. */
(() => {
  'use strict';
  const statuses = Object.freeze({ draft:'Draft', submitted:'Diajukan', verification:'Dalam verifikasi', revision:'Perlu perbaikan', accepted:'Diterima', waitlist:'Cadangan', rejected:'Ditolak' });
  function validate(payload, today = new Date()) {
    const data = {};
    const errors = {};
    for (const [field, min, max] of [['applicant_name',2,120],['parent_name',2,120],['address',5,600],['previous_school',0,160]]) {
      data[field] = String(payload[field] ?? '').trim();
      if (data[field].length < min || data[field].length > max) errors[field] = `Isi ${min}–${max} karakter setelah spasi tepi dibuang.`;
    }
    data.phone = String(payload.phone ?? '').trim();
    if (!/^\+?[0-9]{8,15}$/.test(data.phone)) errors.phone = 'Gunakan 8–15 digit, boleh diawali +, tanpa spasi atau tanda hubung.';
    data.birth_date = String(payload.birth_date ?? '');
    const date = new Date(data.birth_date + 'T00:00:00Z');
    const localToday = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.birth_date) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== data.birth_date || data.birth_date < '2000-01-01' || data.birth_date > localToday) errors.birth_date = 'Pilih tanggal lahir yang valid, mulai 1 Januari 2000 dan tidak melewati hari ini.';
    data.consent = payload.consent === true;
    if (!data.consent) errors.consent = 'Persetujuan kebijakan pengujian wajib diberikan.';
    data.privacy_version = globalThis.MIM_PORTAL_CONFIG?.privacyVersion || 'staging-1';
    return { data, errors };
  }
  function filter(rows, query, status) {
    const q = String(query || '').trim().toLocaleLowerCase('id');
    return rows.filter(row => (!status || row.status === status) && `${row.applicant_name} ${row.registration_number || ''}`.toLocaleLowerCase('id').includes(q));
  }
  function summary(rows) {
    const counts = Object.fromEntries(Object.keys(statuses).map(key => [key, 0]));
    for (const row of rows) if (Object.hasOwn(counts, row.status)) counts[row.status]++;
    return counts;
  }
  globalThis.MIM_PPDB_DATA = Object.freeze({ statuses, validate, filter, summary });
})();
