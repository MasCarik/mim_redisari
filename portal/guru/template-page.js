import {grades, formats, sources, legalNote, templateLines, templateDocx} from './lesson-templates.js';

const form = document.querySelector('#template-form');
const paper = document.querySelector('#print-document');
const status = document.querySelector('#template-status');
const selection = () => [form.elements.grade.value, form.elements.format.value];
function render() {
  paper.replaceChildren(...templateLines(...selection()).map((text, index) => {
    const element = document.createElement(index === 0 ? 'h2' : /^[A-G]\. |^CATATAN PENGGUNAAN/.test(text) ? 'h3' : 'p');
    element.textContent = text;
    return element;
  }));
  const [grade, format] = selection();
  status.textContent = `${formats[format]} · kelas ${grades.find(g => g.grade === grade).roman} siap diunduh.`;
}
form.addEventListener('change', render);
form.addEventListener('submit', event => {
  event.preventDefault();
  const [grade, format] = selection();
  const blob = new Blob([templateDocx(grade, format)], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `template-rencana-pembelajaran-kelas-${grade}-${format}.docx`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Dokumen Word disiapkan untuk diunduh. Isi dan periksa CP, tujuan, kegiatan serta asesmen sebelum digunakan.';
});
document.querySelector('#print-template').addEventListener('click', () => window.print());
document.querySelector('#legal-note').textContent = legalNote;
for (const source of sources) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = source.url;
  link.textContent = source.title;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  item.append(link, document.createTextNode(` — ${source.locator}`));
  document.querySelector('#source-list').append(item);
}
render();
