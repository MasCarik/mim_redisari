import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {
  catalogue, catalog, identityFields, profileFields, gradeGuidance, subjectApplicability,
  createTemplate, validateTemplate, computeTotals,
} from '../portal/guru/catalog.js';
import {kinds} from '../portal/guru/model.js';

const clone = value => JSON.parse(JSON.stringify(value));
const blankRow = t => Object.fromEntries(t.columns.map(c => [c.key, '']));
const change = (payload, fn) => { const copy = clone(payload); fn(copy); return copy; };
const rejects = (payload, fn) => assert.throws(() => validateTemplate(change(payload, fn)), /validation:/);
const bytes = p => new TextEncoder().encode(JSON.stringify(p)).length;
const ids = ['prota', 'prosem', 'kalender', 'minggu-efektif', 'pemetaan-cp', 'atp', 'modul-ajar',
  'rpp-ringkas', 'bahan-ajar', 'lkpd', 'media', 'kisi-kisi', 'bank-soal', 'rubrik', 'kktp',
  'analisis-asesmen', 'remedial', 'pengayaan', 'jurnal-mengajar', 'absensi-kosong',
  'nilai-kosong', 'kontak-kosong', 'program-wali', 'refleksi-guru', 'supervisi', 'indeks-bukti'];

test('snapshot kontrak: tepat 26 alur kerja berbeda dan empat jenis legacy', () => {
  assert.equal(catalog, catalogue);
  assert.deepEqual(catalogue.map(t => t.id), ids);
  assert.equal(new Set(catalogue.map(t => t.title)).size, 26);
  assert.deepEqual([...new Set(catalogue.map(t => t.kind))].sort(), Object.keys(kinds).sort());
  const structures = catalogue.map(t => JSON.stringify({fields: t.fields, tables: t.tables}));
  assert.equal(new Set(structures).size, 26);
  assert.deepEqual(clone(catalogue), catalogue);
  for (const t of catalogue) {
    assert.equal(t.version, 1);
    assert.deepEqual(t.grades, [1, 2, 3, 4, 5, 6]);
    assert.ok(t.roles.length && t.level && t.help && t.sources.length);
    assert.match(t.help, /bukan format nasional universal wajib/);
    assert.match(t.help, /tidak ada CP bawaan/);
    assert.match(t.help, /PKKM belum terverifikasi/);
    assert.ok(Object.isFrozen(t) && Object.isFrozen(t.fields) && Object.isFrozen(t.tables));
    assert.equal(new Set(t.fields.map(f => f.key)).size, t.fields.length);
    assert.equal(new Set(t.tables.map(f => f.key)).size, t.tables.length);
    for (const f of [...t.fields, ...t.tables.flatMap(v => v.columns)]) {
      assert.ok(f.key && f.label && ['text', 'long', 'number'].includes(f.type));
      assert.ok(f.maxLength > 0);
      assert.equal(Object.hasOwn(f, 'default'), false, 'no invented content');
    }
  }
});

test('sumber menunjuk ID registry dan lokator; tidak membawa metadata legal pengguna', async () => {
  const registry = JSON.parse(await readFile(new URL('../supabase/guru-references.json', import.meta.url)));
  const valid = new Set(registry.sources.map(s => s.sourceid));
  for (const t of catalogue) for (const source of t.sources) {
    assert.deepEqual(Object.keys(source), ['id', 'locator']);
    assert.ok(valid.has(source.id), source.id);
    assert.match(source.locator, /halaman/);
  }
  assert.ok(catalogue.some(t => t.sources.some(s => s.id === 'kbc')));
});

test('panduan operasional enam kelas, fase A/B/C dan cakupan mapel MI manual opsional', () => {
  assert.deepEqual(gradeGuidance.map(g => g.phase), ['A', 'A', 'B', 'B', 'C', 'C']);
  assert.equal(new Set(gradeGuidance.map(g => g.help)).size, 6);
  for (const g of gradeGuidance) assert.ok(g.help.length > 100);
  for (const id of ['quran-hadis', 'akidah-akhlak', 'fikih', 'ski', 'bahasa-arab', 'pancasila',
    'bahasa-indonesia', 'matematika', 'ipas', 'pjok', 'seni', 'bahasa-inggris', 'mulok', 'ismuba']) {
    assert.ok(subjectApplicability.some(s => s.id === id));
  }
  for (const id of ['ski', 'ipas']) assert.deepEqual(subjectApplicability.find(s => s.id === id).grades, [3, 4, 5, 6]);
  assert.equal(subjectApplicability.find(s => s.id === 'ismuba').manual, true);
  assert.equal(subjectApplicability.find(s => s.id === 'ismuba').optional, true);
  for (const t of catalogue) {
    assert.deepEqual(t.gradeGuidance, gradeGuidance);
    assert.deepEqual(t.subjectApplicability, subjectApplicability);
  }
});

for (const t of catalogue) for (let grade = 1; grade <= 6; grade++) {
  test(`${t.id}: kosong valid kelas ${grade}, nested exact strings dan round trip`, () => {
    const p = createTemplate(t.id, {grade: String(grade)});
    assert.equal(validateTemplate(p), p);
    assert.equal(p.identity.phase, ['A', 'A', 'B', 'B', 'C', 'C'][grade - 1]);
    assert.equal(p.template_version, 1);
    assert.equal(p.kind, t.kind);
    assert.deepEqual(Object.keys(p), ['kind', 'title', 'template_id', 'template_version', 'identity', 'values', 'tables']);
    assert.deepEqual(Object.keys(p.identity), identityFields.map(f => f.key));
    assert.ok(Object.values(p.identity).every(v => typeof v === 'string'));
    assert.deepEqual(p.values, Object.fromEntries(t.fields.map(f => [f.key, ''])));
    assert.deepEqual(p.tables, Object.fromEntries(t.tables.map(f => [f.key, []])));
    assert.deepEqual(validateTemplate(clone(p)), p);
    assert.ok(bytes(p) < 65536);
    for (const section of ['identity', 'values', 'tables']) {
      rejects(p, q => { q[section].unknown = ''; });
      if (Object.keys(p[section]).length) rejects(p, q => { delete q[section][Object.keys(q[section])[0]]; });
    }
    rejects(p, q => { q.title = '  \n\t'; });
    rejects(p, q => { q.kind = 'unknown'; });
    rejects(p, q => { q.template_version = '1'; });
    rejects(p, q => { q.template_id = 'nonexistent'; });
  });
}

test('snapshot default dan identitas lengkap; override profil tanpa mutasi atau referensi hidup', () => {
  assert.deepEqual(profileFields.map(f => f.key), ['name', 'number', 'school', 'nsm', 'npsn', 'address', 'head', 'headNumber', 'place']);
  const defaults = createTemplate('rpp-ringkas');
  assert.deepEqual(defaults.identity, {
    name: '', number: '', school: 'MI Muhammadiyah Redisari', nsm: '', npsn: '', address: '',
    head: '', headNumber: '', place: '', year: '', semester: '', grade: '1', phase: 'A',
    subject: '', group: '', label: '', date: '',
  });
  assert.deepEqual(defaults.values, {topic: '', duration: '', objectives: '', steps: '', assessment: '', resources: ''});
  assert.deepEqual(defaults.tables, {});
  const profile = Object.fromEntries(profileFields.map(f => [f.key, `Override ${f.key}`]));
  profile.school = '';
  const assignment = {profile_id: '11111111-1111-4111-8111-111111111111', year: '2026/2027', semester: '2', grade: '6', subject: 'ISMUBA manual', group: 'B', label: 'Konteks lokal'};
  const before = clone({profile, assignment});
  const p = createTemplate('modul-ajar', assignment, profile);
  for (const f of profileFields) assert.equal(p.identity[f.key], profile[f.key]);
  assert.equal(p.identity.grade, '6');
  assert.equal(p.identity.phase, 'C');
  assert.equal(Object.hasOwn(p.identity, 'profile_id'), false);
  assert.deepEqual({profile, assignment}, before);
  const archive = clone(p);
  profile.name = 'Profil baru'; assignment.grade = '2';
  const newer = createTemplate('modul-ajar', assignment, profile);
  assert.notEqual(newer.identity.name, archive.identity.name);
  assert.equal(archive.identity.phase, 'C');
  assert.deepEqual(p, archive);
  newer.values.objectives = 'Baru';
  assert.equal(createTemplate('modul-ajar').values.objectives, '');
});

test('pembuat menolak input malformed, pembungkus row dan metadata legal / fase pengguna', () => {
  for (const bad of [null, [], 1, '', true, new Date(), Object.create({grade: '1'})]) {
    assert.throws(() => createTemplate('prota', bad), /validation:/);
    assert.throws(() => createTemplate('prota', {}, bad), /validation:/);
  }
  for (const bad of [{phase: 'A'}, {owner_id: 'x'}, {payload: {}}, {grade: 1}, {grade: ''}, {grade: '7'}, {grade: '01'}, {profile_id: 'x'.repeat(37)}, {year: null}]) {
    assert.throws(() => createTemplate('prota', bad), /validation:/);
  }
  for (const bad of [{name: 2}, {school: null}, {legal: 'approved'}, {sources: []}, {npsn: 'x'.repeat(65)}, {address: 'x'.repeat(501)}]) {
    assert.throws(() => createTemplate('prota', {}, bad), /validation:/);
  }
  assert.throws(() => createTemplate('missing'), /validation:/);
  assert.throws(() => createTemplate('toString'), /validation:/);
  const proto = JSON.parse('{"__proto__":{"name":"bad"}}');
  assert.throws(() => createTemplate('prota', {}, proto), /validation:/);
});

test('validasi exact keys seluruh tingkat, tipe ketat, objek berbahaya dan siklus', () => {
  const p = createTemplate('modul-ajar');
  for (const bad of [null, [], '', true, 1, new Date(), Object.create(p)]) assert.throws(() => validateTemplate(bad), /validation:/);
  for (const key of Object.keys(p)) rejects(p, q => { delete q[key]; });
  for (const key of ['status', 'approved', 'sources', 'legal', 'version', 'owner_id', 'snapshot']) rejects(p, q => { q[key] = 'forged'; });
  for (const key of ['title', 'kind', 'template_id']) for (const value of [null, 1, false, [], {}]) rejects(p, q => { q[key] = value; });
  for (const version of [0, 2, null, true]) rejects(p, q => { q.template_version = version; });
  rejects(p, q => { q.kind = 'asesmen'; });
  for (const key of ['identity', 'values', 'tables']) for (const bad of [null, [], 1]) rejects(p, q => { q[key] = bad; });
  for (const grade of ['', '0', '7', '01', '1 ', 1]) rejects(p, q => { q.identity.grade = grade; });
  for (const phase of ['', 'B', 'a', null]) rejects(p, q => { q.identity.phase = phase; });
  rejects(p, q => { q.values.objectives = 0; });
  rejects(p, q => { q.identity.nsm = 1234; });
  const symbol = clone(p); symbol[Symbol('hidden')] = '';
  assert.throws(() => validateTemplate(symbol), /validation:/);
  const hidden = clone(p); Object.defineProperty(hidden.values, 'hidden', {value: ''});
  assert.throws(() => validateTemplate(hidden), /validation:/);
  const getter = clone(p); Object.defineProperty(getter, 'title', {enumerable: true, get() { throw Error('getter executed'); }});
  assert.throws(() => validateTemplate(getter), /validation: payload.title/);
  const cycle = clone(p); cycle.values.objectives = cycle;
  assert.throws(() => validateTemplate(cycle), /validation:/);
  const polluted = clone(p); Object.setPrototypeOf(polluted.values, {legal: 'fake'});
  assert.throws(() => validateTemplate(polluted), /validation:/);
});

test('semua tabel editable: exact keys baris, tipe dan batas 60 baris', () => {
  for (const t of catalogue) for (const td of t.tables.filter(t => !t.printOnly)) {
    const p = createTemplate(t.id);
    const row = blankRow(td);
    p.tables[td.key] = [row];
    assert.equal(validateTemplate(p), p);
    rejects(p, q => { q.tables[td.key][0].student = 'Nama'; });
    for (const c of td.columns) {
      rejects(p, q => { delete q.tables[td.key][0][c.key]; });
      rejects(p, q => { q.tables[td.key][0][c.key] = null; });
      rejects(p, q => { q.tables[td.key][0][c.key] = 'x'.repeat(c.maxLength + 1); });
    }
    p.tables[td.key] = Array.from({length: 60}, () => blankRow(td));
    validateTemplate(p);
    rejects(p, q => { q.tables[td.key].push(blankRow(td)); });
    rejects(p, q => { q.tables[td.key] = {}; });
    rejects(p, q => { q.tables[td.key][0] = []; });
    const sparse = clone(p); delete sparse.tables[td.key][1];
    assert.throws(() => validateTemplate(sparse), /validation:/);
    const extra = clone(p); extra.tables[td.key].extra = 'secret';
    assert.throws(() => validateTemplate(extra), /validation:/);
    const accessor = clone(p); Object.defineProperty(accessor.tables[td.key], '0', {enumerable: true, get() { throw Error('getter'); }});
    assert.throws(() => validateTemplate(accessor), /validation:/);
  }
});

test('privasi: tiga tabel cetak tetap kosong tanpa identitas, nilai atau kontak individu editable', () => {
  const printTemplates = catalogue.filter(t => t.tables.some(td => td.printOnly));
  assert.deepEqual(printTemplates.map(t => t.id), ['absensi-kosong', 'nilai-kosong', 'kontak-kosong']);
  for (const t of printTemplates) {
    const p = createTemplate(t.id);
    for (const td of t.tables) {
      assert.equal(td.printOnly, true);
      assert.equal(td.blankRows, 30);
      assert.deepEqual(p.tables[td.key], []);
      rejects(p, q => { q.tables[td.key] = [blankRow(td)]; });
      rejects(p, q => { q.tables[td.key] = [{name: 'Nama rahasia', phone: '08123456789', score: '90'}]; });
      rejects(p, q => { q.tables[td.key] = Array(30).fill({}); });
    }
    rejects(p, q => { q.values.name = 'Nama'; });
    rejects(p, q => { q.identity.student = 'Nama'; });
    assert.deepEqual(computeTotals(p), p);
  }
  const editable = catalogue.flatMap(t => [...t.fields, ...t.tables.filter(td => !td.printOnly).flatMap(td => td.columns)]);
  for (const f of editable) assert.doesNotMatch(f.key, /^(student|guardian|phone|address|name|score|nisn|nik|contact)$/i);
  // Free text is not anonymisation: no claim to identify all PII inside arbitrary prose.
});

test('total JP, hari efektif dan distribusi: validasi mendeteksi pemalsuan tanpa mutasi', () => {
  const cases = [
    ['prota', 'units', {unit: '', objective: '', semester1: '12', semester2: '8', total: ''}, 'total', '20'],
    ['minggu-efektif', 'months', {month: '', scheduled: '24', excluded: '4', effective: ''}, 'effective', '20'],
    ['analisis-asesmen', 'results', {objective: '', support: '3', developing: '5', achieved: '12', total: '', followup: ''}, 'total', '20'],
  ];
  for (const [id, key, row, output, result] of cases) {
    const p = createTemplate(id); p.tables[key] = [row];
    const original = clone(p);
    assert.throws(() => validateTemplate(p), /validation:/);
    const calculated = computeTotals(p);
    assert.deepEqual(p, original);
    assert.equal(calculated.tables[key][0][output], result);
    validateTemplate(calculated);
    rejects(calculated, q => { q.tables[key][0][output] = '21'; });
    const operands = catalogue.find(t => t.id === id).tables.find(t => t.key === key).columns.find(c => c.key === output).computed.keys;
    p.tables[key][0][operands[0]] = '';
    assert.equal(computeTotals(p).tables[key][0][output], '');
    for (const operand of operands) p.tables[key][0][operand] = '0';
    assert.equal(computeTotals(p).tables[key][0][output], '0');
    if (id === 'minggu-efektif') {
      p.tables[key][0].excluded = '1';
      assert.throws(() => computeTotals(p), /validation:/);
    }
  }
});

test('angka: string desimal eksplisit, batas, bilangan bulat dan presisi', () => {
  for (const t of catalogue) {
    const p = createTemplate(t.id);
    for (const f of t.fields.filter(f => f.type === 'number')) {
      for (const bad of ['-1', 'NaN', 'Infinity', '1e2', ' 1', '01', '+1', '100001', 1]) rejects(p, q => { q.values[f.key] = bad; });
      const valid = change(p, q => { q.values[f.key] = String(f.max); }); validateTemplate(valid);
    }
    for (const td of t.tables.filter(t => !t.printOnly)) for (const f of td.columns.filter(f => f.type === 'number' && !f.computed)) {
      p.tables[td.key] = [blankRow(td)];
      for (const bad of ['-1', 'NaN', 'Infinity', '1e2', '1,2', '01', ' 1', '+1', '100001', '0.001', 1, ...(f.integer ? ['1.1'] : [])]) {
        rejects(p, q => { q.tables[td.key][0][f.key] = bad; });
      }
      const valid = change(p, q => { q.tables[td.key][0][f.key] = f.integer ? '1' : '1.25'; });
      validateTemplate(valid);
    }
  }
});

test('teks: batas Unicode, kontrol terlarang, multiline dan data literal tanpa eksekusi', () => {
  const p = createTemplate('modul-ajar');
  for (const ch of ['\0', '\u0001', '\u0008', '\u000b', '\u000c', '\u001f', '\u007f', '\u0085', '\u202e', '\u2066', '\ud800', '\udc00']) {
    rejects(p, q => { q.values.objectives = `a${ch}b`; });
    rejects(p, q => { q.identity.name = ch; });
  }
  for (const f of identityFields.filter(f => !f.options)) {
    const good = change(p, q => { q.identity[f.key] = 'a'.repeat(f.maxLength); }); validateTemplate(good);
    rejects(p, q => { q.identity[f.key] = 'a'.repeat(f.maxLength + 1); });
  }
  rejects(p, q => { q.title = 'a'.repeat(201); });
  rejects(p, q => { q.values.objectives = 'a'.repeat(8001); });
  const unicode = change(p, q => { q.values.objectives = '😀'.repeat(8000); q.title = '<script> & "literal"'; q.values.cp = 'baris\nbaru\tindent\r\n'; });
  validateTemplate(unicode);
  assert.equal(unicode.title, '<script> & "literal"');
  rejects(p, q => { q.values.objectives = '😀'.repeat(8001); });
});

test('batas total UTF8 persis 65536 byte, bukan sekadar jumlah karakter', () => {
  const p = createTemplate('modul-ajar');
  const keys = Object.keys(p.values);
  // Fill up to exactly the byte budget, respecting all field lengths.
  let remaining = 65536 - bytes(p);
  for (const key of keys) {
    const count = Math.min(8000, Math.floor(remaining / 3));
    p.values[key] = '界'.repeat(count);
    remaining -= count * 3;
    if (remaining < 3) break;
  }
  const emptyKey = keys.find(key => p.values[key] === '');
  assert.ok(emptyKey);
  p.values[emptyKey] = 'a'.repeat(remaining);
  assert.equal(bytes(p), 65536);
  validateTemplate(p);
  rejects(p, q => { q.values[emptyKey] += 'a'; });
  const oversized = createTemplate('modul-ajar');
  for (const key of keys) oversized.values[key] = '界'.repeat(8000);
  assert.ok(bytes(oversized) > 65536);
  assert.throws(() => validateTemplate(oversized), /validation: bytes/);
  assert.throws(() => computeTotals(oversized), /validation: bytes/);
});
