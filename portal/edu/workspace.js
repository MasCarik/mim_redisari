import {fields,choices,isUUID,validatePayload,consumeAuthCallback,renderPayload,textNode,actionsFor} from '/edu/core.js';
import {createAPI} from '/edu/api.js';
const $ = id => document.getElementById(id);
const api = createAPI(window.MIM_PORTAL_CONFIG);
const actionLabels = {edit:'Edit draft',submit:'Ajukan review',approve:'Setujui hasil review',publish:'Terbitkan',withdraw:'Tarik materi'};
let workspace = null, editing = null, busy = false;
function message(text) { $('message').textContent = text; }
function clear() {
  workspace = null; editing = null;
  $('items').replaceChildren(); $('edit-form').reset(); $('login').reset(); $('roles').textContent = '';
  $('editor').hidden = true; $('workspace').hidden = true; $('logout').hidden = true; $('auth').hidden = false;
}
for (const [key,label] of Object.entries(fields)) {
  const wrapper = textNode(document,'label',label);
  let control;
  if (choices[key]) {
    control = document.createElement('select');
    if (key === 'license') { const option = textNode(document,'option','Belum ditentukan (draft)'); option.value = ''; control.append(option); }
    for (const value of choices[key]) { const option = textNode(document,'option',value); option.value = value; control.append(option); }
  } else {
    control = document.createElement(key === 'title' || key === 'author' ? 'input' : 'textarea');
    control.maxLength = key === 'title' ? 180 : 10000;
    if (key === 'title') control.required = true;
    if (control.tagName === 'TEXTAREA') wrapper.className = 'wide';
  }
  control.name = key; wrapper.append(control); $('fields').append(wrapper);
}
function resetEditor() { editing = null; $('edit-form').reset(); $('editor-title').textContent = 'Draft baru'; $('editor').hidden = false; }
function parseWorkspace(value) {
  if (!value || !isUUID(value.user_id) || !Array.isArray(value.roles) || !value.roles.every(role => typeof role === 'string') || !Array.isArray(value.items)) throw Error('Respons ruang kerja tidak valid.');
  for (const row of value.items) {
    if (!isUUID(row?.id) || !isUUID(row.author_id) || !Number.isInteger(row.version) || row.version < 1 || !['draft','submitted','approved','published','withdrawn'].includes(row.state) || !validatePayload(row.payload).valid || !(row.reviewer_id === null || isUUID(row.reviewer_id)) || !(row.reviewed_version === null || Number.isInteger(row.reviewed_version))) throw Error('Materi ruang kerja tidak memenuhi kontrak. Muat ulang atau hubungi pengelola.');
  }
  return value;
}
function render() {
  $('items').replaceChildren();
  $('roles').textContent = 'Peran Edu: ' + (workspace.roles.filter(role => ['edu_author','edu_reviewer','edu_publisher'].includes(role)).join(', ') || 'belum diberikan; hubungi pengelola.');
  $('new').hidden = !workspace.roles.includes('edu_author');
  if (!workspace.items.length) $('items').append(textNode(document,'p','Belum ada materi yang dapat diakses. Tidak ada draft contoh.','card'));
  for (const row of workspace.items) {
    const card = textNode(document,'article','','card');
    card.append(textNode(document,'span',`${row.state} · versi ${row.version}`,'tag'),textNode(document,'h3',row.payload.title));
    const detail = document.createElement('details'); detail.append(textNode(document,'summary','Periksa seluruh isi materi'),renderPayload(document,row.payload)); card.append(detail);
    const controls = textNode(document,'div','','controls');
    for (const action of actionsFor(row,workspace.roles,workspace.user_id)) {
      const button = textNode(document,'button',actionLabels[action]); button.type = 'button';
      button.onclick = () => {
        if (action === 'edit') {
          editing = row; $('editor-title').textContent = `Edit draft · versi ${row.version}`;
          for (const key of Object.keys(fields)) $('edit-form').elements[key].value = row.payload[key];
          $('editor').hidden = false; $('editor').scrollIntoView(); $('edit-form').elements.title.focus(); return;
        }
        run(async () => {
          if (!actionsFor(row,workspace.roles,workspace.user_id).includes(action)) throw Error('Aksi tidak lagi tersedia. Muat ulang.');
          if (['submit','approve','publish'].includes(action) && !validatePayload(row.payload,true).valid) throw Error('Semua kolom termasuk penulis, sumber dan hak penggunaan harus bermakna. Edit draft sebelum diajukan.');
          if (action === 'approve' && !confirm('Saya telah memeriksa tujuan, langkah, asesmen, adaptasi, atribusi sumber, penulis, serta bukti izin/lisensi. Setujui versi ini?')) return;
          if (action === 'publish' && !confirm('Terbitkan versi yang telah disetujui ke katalog publik?')) return;
          const note = prompt('Catatan tindakan (wajib untuk penarikan; jangan isi data pribadi):','');
          if (note === null) return;
          if (note.trim().length > 1000 || (action === 'withdraw' && note.trim().length < 5)) throw Error('Catatan maksimal 1000 karakter; alasan penarikan minimal 5 karakter.');
          await api.rpc('edu_transition',{p_id:row.id,p_version:row.version,p_action:action,p_note:note.trim()});
          await load(); message('Perubahan status dikonfirmasi backend. Versi tidak dinaikkan oleh transisi.');
        });
      };
      controls.append(button);
    }
    card.append(controls); $('items').append(card);
  }
}
async function load() {
  // Do not retain a stale editor/version after refresh or an access failure.
  workspace = null; editing = null; $('editor').hidden = true; $('edit-form').reset(); $('items').replaceChildren();
  $('items').setAttribute('aria-busy','true'); message('Memuat ruang kerja Edu…');
  try {
    workspace = parseWorkspace(await api.rpc('edu_workspace'));
    $('auth').hidden = true; $('workspace').hidden = false; $('logout').hidden = false; render();
    message('Ruang kerja dimuat. Draft tetap privat sampai publikasi dikonfirmasi.');
  } catch (error) { clear(); $('logout').hidden = !api.authenticated; throw error; }
  finally { $('items').setAttribute('aria-busy','false'); }
}
async function run(work) {
  if (busy) return;
  busy = true;
  for (const button of document.querySelectorAll('button')) button.disabled = true;
  try { await work(); }
  catch (error) { if (!api.authenticated) clear(); message(error.message); }
  finally { busy = false; for (const button of document.querySelectorAll('button')) button.disabled = !api.configured; }
}
$('login').onsubmit = event => {
  event.preventDefault(); const email = event.target.elements.email.value.trim(), password = event.target.elements.password.value;
  event.target.reset();
  run(async () => { clear(); await api.login(email,password); await load(); });
};
$('logout').onclick = () => run(async () => { clear(); try { await api.logout(); } finally { message('Sesi lokal dihapus. Masuk kembali jika diperlukan.'); } });
$('refresh').onclick = () => run(load);
$('new').onclick = resetEditor;
$('cancel').onclick = () => { editing = null; $('edit-form').reset(); $('editor').hidden = true; };
$('edit-form').onsubmit = event => {
  event.preventDefault();
  run(async () => {
    if (!workspace?.roles.includes('edu_author') || (editing && !actionsFor(editing,workspace.roles,workspace.user_id).includes('edit'))) throw Error('Tidak memiliki akses menyimpan draft ini.');
    const checked = validatePayload(Object.fromEntries(new FormData(event.target)));
    if (!checked.valid) throw Error(Object.entries(checked.errors).map(([key,value]) => `${fields[key] || key}: ${value}`).join(' '));
    const id = await api.rpc('edu_save',{p_id:editing?.id || null,p_version:editing?.version || 0,p_payload:checked.data});
    if (!isUUID(id)) throw Error('Konfirmasi simpan tidak valid. Muat ulang sebelum mencoba lagi.');
    await load(); message('Draft tersimpan ke backend. Penyimpanan menaikkan versi dan membatalkan persetujuan lama. Belum diterbitkan.');
  });
};
window.addEventListener('offline',() => message('Anda offline. Jangan menganggap perubahan tersimpan sebelum ada konfirmasi backend.'));
window.addEventListener('pagehide',() => { api.clear(); clear(); });
async function start() {
  let callback;
  try { callback = consumeAuthCallback(location,history); }
  catch (error) { message(error.message); $('login').querySelector('button').disabled = !api.configured; return; }
  $('login').querySelector('button').disabled = !api.configured;
  if (!api.configured) { message('Backend Edu belum dikonfigurasi. Login dan penyimpanan nonaktif; tidak ada data disimpan.'); return; }
  if (callback) await run(async () => { await api.callback(callback); await load(); });
  else message('Silakan masuk dengan akun existing yang memiliki peran Edu.');
}
start();
