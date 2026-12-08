import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {grades, formats, templateLines, templateDocx} from '../portal/guru/lesson-templates.js';
import {crc32} from '../portal/guru/exporter.js';

function unzip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const files = {};
  let pos = 0;
  while (view.getUint32(pos, true) === 0x04034b50) {
    const size = view.getUint32(pos + 18, true);
    const length = view.getUint16(pos + 26, true);
    const extra = view.getUint16(pos + 28, true);
    const name = decoder.decode(bytes.slice(pos + 30, pos + 30 + length));
    const start = pos + 30 + length + extra;
    const body = bytes.slice(start, start + size);
    assert.equal(crc32(body), view.getUint32(pos + 14, true));
    files[name] = decoder.decode(body);
    pos = start + size;
  }
  assert.equal(view.getUint32(pos, true), 0x02014b50);
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
  return files;
}

test('enam kelas mencakup fase A, B dan C', () => {
  assert.deepEqual(grades.map(g => g.phase), ['A','A','B','B','C','C']);
  assert.equal(new Set(grades.map(g => g.guidance)).size, 6);
});
for (const grade of grades) for (const format of Object.keys(formats)) {
  test(`template kelas ${grade.grade} / ${format}: isi dan ekspor Word`, () => {
    const lines = templateLines(grade.grade, format);
    const text = lines.join('\n');
    assert.match(text, new RegExp(`KELAS ${grade.roman} MI · FASE ${grade.phase}`));
    for (const component of ['TUJUAN PEMBELAJARAN — KOMPONEN MINIMUM', 'LANGKAH PEMBELAJARAN — KOMPONEN MINIMUM', 'PENILAIAN / ASESMEN — KOMPONEN MINIMUM']) assert.ok(text.includes(component));
    assert.match(text, /Status perubahan\/pencabutan terkini belum diverifikasi/);
    assert.match(text, /tetap kosong sebelum pembelajaran terlaksana/);
    assert.match(text, /Tidak ada CP atau alokasi JP otomatis/);
    assert.equal(text.includes('PENGEMBANGAN MODUL'), format === 'pengembangan');
    const files = unzip(templateDocx(grade.grade, format));
    assert.deepEqual(Object.keys(files), ['[Content_Types].xml', '_rels/.rels', 'word/document.xml']);
    const document = files['word/document.xml'];
    assert.match(document, /w:pgSz w:w="11906" w:h="16838"/);
    assert.equal((document.match(/<w:p>/g) || []).length, lines.length);
    assert.match(document, /KOMPONEN MINIMUM/);
    assert.match(files['_rels/.rels'], /Target="word\/document.xml"/);
  });
}
test('pilihan tidak valid ditolak', () => {
  for (const grade of ['0','7',1,null,'<script>']) assert.throws(() => templateLines(grade, 'ringkas'));
  for (const format of ['unknown','toString','__proto__',null]) assert.throws(() => templateDocx('1', format));
});
test('halaman tersedia dari Ruang Guru, tanpa ketergantungan autentikasi', async () => {
  const root = new URL('../portal/guru/', import.meta.url);
  const index = await readFile(new URL('index.html', root), 'utf8');
  const page = await readFile(new URL('template.html', root), 'utf8');
  const script = await readFile(new URL('template-page.js', root), 'utf8');
  assert.match(index, /href="template.html"/);
  assert.match(page, /src="template-page.js"/);
  for (const grade of grades) assert.ok(page.includes(`value="${grade.grade}"`));
  assert.match(script, /window.print\(\)/);
  assert.match(script, /URL.revokeObjectURL/);
  assert.doesNotMatch(script, /localStorage|sessionStorage|fetch\(|innerHTML/);
});
