import {fields,choices,isUUID,validatePayload,consumeAuthCallback,renderPayload,textNode,actionsFor} from '/edu/core.js';
import {createAPI} from '/edu/api.js';
import {defaultCurriculum,curriculumChoices,curriculumLabels,validateCurriculum,renderCurriculum,readiness} from '/edu/curriculum.js';
import {grades,phaseFor,groupByGrade,identityFields,emptyIdentity,validateIdentity,renderIdentity} from '/edu/teacher-copy.js';
import {validateMedia,renderMedia,renderStudentSheet} from '/edu/media.js';
const $ = id => document.getElementById(id);
// Public class links choose only a filter; authorization remains entirely server-side.
const requestedGrade = new URLSearchParams(location.search).get('kelas');
const initialGrade = /^[1-6]$/.test(requestedGrade || '') ? requestedGrade : '1';
let selectedGrade = initialGrade;
const classNav = textNode(document,'nav','','controls class-nav');
classNav.setAttribute('aria-label','Pilih kelas bahan ajar privat');
$('items').before(textNode(document,'h2','Bahan ajar per kelas · privat'),textNode(document,'p','Paket awal per kelas, bukan perangkat seluruh mapel/semester. Fase A: kelas 1–2; B: 3–4; C: 5–6. Akses saat ini mengikuti ruang pengelola existing. Akun guru berizin perlu provision yang disetujui; belum ada peran baca guru tersendiri.'),classNav);
const api = createAPI(window.MIM_PORTAL_CONFIG);
const actionLabels = {edit:'Edit draft',submit:'Ajukan review',approve:'Setujui hasil review',publish:'Terbitkan',withdraw:'Tarik materi'};
let workspace = null, editing = null, busy = false;
const preview = textNode(document,'article','','card private-preview');
preview.id = 'private-preview'; preview.hidden = true;
$('workspace').before(preview);
let restorePrintDetails=()=>{};
function finishPrint() { restorePrintDetails(); restorePrintDetails=()=>{}; document.body.classList.remove('printing-private'); }
function preparePrint() {
  if(preview.hidden)return;
  finishPrint();
  const details=[...preview.querySelectorAll('.teacher-panel details')].map(el=>[el,el.open]);
  if(preview.dataset.printMode==='teacher')for(const [el] of details)el.open=true;
  restorePrintDetails=()=>{for(const [el,open] of details)el.open=open;};
  document.body.classList.add('printing-private');
}
function closePreview() { finishPrint(); preview.hidden = true; preview.replaceChildren(); $('workspace').hidden = !workspace; document.body.classList.remove('preview-fullwidth'); }
function showPreview(row) {
  closePreview();
  const back = textNode(document,'button','Tutup pratinjau'); back.type='button'; back.onclick=closePreview;
  const print = textNode(document,'button','Cetak paket privat'); print.type='button';
  const controls=textNode(document,'div','','controls'); controls.append(back,print);
  let identity=emptyIdentity();
  const form=document.createElement('form'); form.className='identity-form'; form.autocomplete='off';
  form.append(textNode(document,'h2','Identitas salinan guru'),textNode(document,'p','Hanya guru pengguna/pengampu, bukan pengganti penulis atau penelaah. Tidak mengubah status, versi, atribusi atau audit. Isian hanya di memori pratinjau, dihapus saat ditutup/keluar. Jangan isi data murid. Cetak atau simpan PDF melalui browser; simpan salinan privat dengan aman.'));
  const grid=textNode(document,'div','','form-grid');
  for(const [key,[label,max]] of Object.entries(identityFields)) {
    const wrapper=textNode(document,'label',label),input=document.createElement('input');
    input.name='copy_'+key; input.maxLength=max; input.value=identity[key]; input.autocomplete='off';
    wrapper.append(input); grid.append(wrapper);
  }
  const apply=textNode(document,'button','Terapkan / ganti identitas'); apply.type='submit';
  const reset=textNode(document,'button','Reset identitas'); reset.type='button';
  const feedback=textNode(document,'p',''); feedback.setAttribute('role','status');
  let identityBlock=renderIdentity(document,identity,row.payload.grade);
  let valid=true;
  const update=()=>{
    const checked=validateIdentity(Object.fromEntries(Object.keys(identityFields).map(k=>[k,form.elements['copy_'+k].value])));
    valid=checked.valid; feedback.textContent=checked.errors.join(' '); print.disabled=!valid;
    if(valid) { identity=checked.data; const next=renderIdentity(document,identity,row.payload.grade); identityBlock.replaceWith(next); identityBlock=next; }
    else identityBlock.replaceChildren(textNode(document,'p','Identitas tidak valid; perbaiki sebelum mencetak.'));
  };
  form.append(grid,apply,reset,feedback); form.onsubmit=e=>{e.preventDefault();update();};
  form.oninput=update;
  reset.onclick=()=>{identity=emptyIdentity();for(const k of Object.keys(identityFields))form.elements['copy_'+k].value=identity[k];update();};
  print.onclick=()=>{update();if(!valid)return;preparePrint();try{window.print();}finally{finishPrint();}};
  const checked=validateMedia(row.media);
  const teacher=textNode(document,'section','','preview-panel teacher-panel');
  teacher.dataset.view='teacher';
  teacher.append(textNode(document,'h2','Panduan guru'));
  if(checked.valid)teacher.append(textNode(document,'p',row.media.guide,'teacher-guide'));
  else teacher.append(textNode(document,'p',checked.missing?'Media interaktif belum tersedia. Panduan asli tetap tersedia.':'Media tidak valid / versi tidak didukung. Panduan asli tetap tersedia; hubungi pengelola.','notice'));
  const full=document.createElement('details');full.append(textNode(document,'summary','Panduan lengkap, asesmen dan metadata editorial'),renderPayload(document,row.payload),renderCurriculum(document,row.curriculum),textNode(document,'p','Catatan editorial privat: '+(row.editorial_notes||'Belum diisi')));teacher.append(full);
  const nav=textNode(document,'nav','','controls preview-navigation screen-only');nav.setAttribute('aria-label','Tampilan paket');
  const panels={teacher};
  if(checked.valid){
    const media=textNode(document,'section','','preview-panel');media.dataset.view='media';media.append(renderMedia(document,row.media));
    const worksheet=textNode(document,'section','','preview-panel');worksheet.dataset.view='worksheet';worksheet.append(renderStudentSheet(document,row.media));
    panels.media=media;panels.worksheet=worksheet;
  }
  const labels={teacher:'Panduan guru',media:'Media murid',worksheet:'LKPD'};
  for(const [key,panel] of Object.entries(panels)){
    const b=textNode(document,'button',labels[key]);b.type='button';b.dataset.view=key;b.setAttribute('aria-pressed',String(key==='teacher'));
    panel.hidden=key!=='teacher';b.onclick=()=>{for(const [k,p] of Object.entries(panels))p.hidden=k!==key;for(const n of nav.querySelectorAll('button'))n.setAttribute('aria-pressed',String(n===b));};nav.append(b);
  }
  const printLabel=textNode(document,'label','Mode cetak (terpisah dari tampilan)','print-mode-label');const printMode=document.createElement('select');printMode.name='print_mode';
  for(const key of Object.keys(panels)){const o=textNode(document,'option',labels[key]);o.value=key;printMode.append(o);}
  preview.dataset.printMode='teacher';printMode.onchange=()=>{preview.dataset.printMode=printMode.value;};printLabel.append(printMode);controls.append(printLabel);
  const wide=textNode(document,'button','Presentasi lebar penuh');wide.type='button';wide.setAttribute('aria-pressed','false');wide.onclick=()=>{wide.setAttribute('aria-pressed',String(document.body.classList.toggle('preview-fullwidth')));};controls.append(wide);
  preview.append(controls,textNode(document,'p',`PRIVAT · ${row.state} · versi ${row.version} · Belum boleh dianggap materi resmi. Cetakan memuat isi privat; simpan dengan aman.`,'notice'),textNode(document,'h1',row.payload.title),textNode(document,'p','Draft berbantuan AI tetap privat; keselarasan CP/KOM belum diverifikasi. Belum diuji di kelas. Sumber resmi bukan pengesahan MI/KBC. Periksa isi, kunci, penyusun manusia dan hak/lisensi sebelum digunakan. Penulis tidak dapat menyetujui sendiri.'),textNode(document,'p',`Penulis / atribusi: ${row.payload.author||'Belum diisi'}\nSumber: ${row.payload.sources||'Belum diisi'}\nLisensi: ${row.payload.license||'Belum ditentukan'} · Hak penggunaan belum diverifikasi. Ilustrasi geometris asli antarmuka; lisensi sumber tidak otomatis berlaku pada seluruh paket.`,'provenance'),nav,...Object.values(panels));
  if(checked.valid){
    for(const [mode,cls] of [['media','print-media'],['worksheet','print-worksheet']]){
      const sheet=renderStudentSheet(document,row.media,mode);sheet.className+=' print-student '+cls;preview.append(sheet);
    }
  }
  preview.insertBefore(form,controls.nextSibling);
  form.after(identityBlock);
  $('workspace').hidden=true; $('editor').hidden=true;
  preview.hidden=false; preview.scrollIntoView(); back.focus();
}
window.addEventListener('beforeprint',preparePrint);
window.addEventListener('afterprint',finishPrint);
function message(text) { $('message').textContent = text; }
function clear() {
  closePreview();
  workspace = null; editing = null;
  selectedGrade=initialGrade; classNav.replaceChildren();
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
const metadataPanel = document.createElement('details');
metadataPanel.append(textNode(document,'summary','2 · Kurikulum, KBC dan pemeriksaan editorial'));
metadataPanel.append(textNode(document,'p','MIM Redisari menggunakan KBC (konfirmasi pengelola). KBC lintas kegiatan, bukan mata pelajaran terpisah. CP adalah capaian akhir fase, bukan otomatis target semester. Panca Cinta dan dimensi dipilih hanya bila relevan.'));
const metadataFields = textNode(document,'div','','form-grid');
for (const [key,label] of Object.entries(curriculumLabels)) {
  const wrapper=textNode(document,'label',label), options=curriculumChoices[key];
  const control=document.createElement(options?'select':key==='cp_citation'||key==='cp_reason'?'textarea':'input');
  control.name='curriculum_'+key;
  if (options) {
    control.multiple=['panca_cinta','dimensions'].includes(key);
    if (['phase','context'].includes(key)) { const o=textNode(document,'option','Belum diisi'); o.value=''; control.append(o); }
    for(const value of options) { const o=textNode(document,'option',value); o.value=value; control.append(o); }
  } else control.maxLength=key==='subject'?120:2000;
  wrapper.append(control); metadataFields.append(wrapper);
}
metadataPanel.append(metadataFields,textNode(document,'p','Verified adalah pernyataan pemeriksaan editorial, bukan sertifikasi hukum. Kutipan CP publik; bukti izin privat hanya dicatat di bawah. Jangan mengunggah buku hanya karena tersedia gratis.'));
const privateLabel=textNode(document,'label','Catatan editorial privat / lokasi bukti izin (tanpa data pribadi atau rahasia)');
const notes=document.createElement('textarea'); notes.name='editorial_notes'; notes.maxLength=4000; privateLabel.append(notes); metadataPanel.append(privateLabel);
$('fields').parentElement.after(metadataPanel);
function fillCurriculum(c=defaultCurriculum(),note='') {
  for(const key of Object.keys(curriculumLabels)) {
    const control=$('edit-form').elements['curriculum_'+key];
    if(control.multiple) for(const o of control.options) o.selected=c[key].includes(o.value);
    else control.value=c[key];
  }
  notes.value=note;
}
function readCurriculum() {
  const c=defaultCurriculum();
  for(const key of Object.keys(curriculumLabels)) { const control=$('edit-form').elements['curriculum_'+key]; c[key]=control.multiple?[...control.selectedOptions].map(o=>o.value):control.value.trim(); }
  return c;
}
function resetEditor() { editing = null; $('edit-form').reset(); fillCurriculum(); $('editor-title').textContent = 'Draft baru'; $('editor').hidden = false; }
function parseWorkspace(value) {
  if (!value || !isUUID(value.user_id) || !Array.isArray(value.roles) || !value.roles.every(role => typeof role === 'string') || !Array.isArray(value.items)) throw Error('Respons ruang kerja tidak valid.');
  for (const row of value.items) {
    if (!validateCurriculum(row?.curriculum,row?.payload?.grade).valid || (row.editorial_notes !== undefined && typeof row.editorial_notes !== 'string')) throw Error('Metadata ruang kerja tidak valid.');
    if (!isUUID(row?.id) || !isUUID(row.author_id) || !Number.isInteger(row.version) || row.version < 1 || !['draft','submitted','approved','published','withdrawn'].includes(row.state) || !validatePayload(row.payload).valid || !(row.reviewer_id === null || isUUID(row.reviewer_id)) || !(row.reviewed_version === null || Number.isInteger(row.reviewed_version))) throw Error('Materi ruang kerja tidak memenuhi kontrak. Muat ulang atau hubungi pengelola.');
  }
  return value;
}
function render(openTarget=true) {
  $('items').replaceChildren();
  $('roles').textContent = 'Peran Edu: ' + (workspace.roles.filter(role => ['edu_author','edu_reviewer','edu_publisher'].includes(role)).join(', ') || 'belum diberikan; hubungi pengelola.');
  $('new').hidden = !workspace.roles.includes('edu_author');
  if (!workspace.items.length) $('items').append(textNode(document,'p','Belum ada materi yang dapat diakses. Tidak ada draft contoh.','card'));
  classNav.replaceChildren();
  const grouped=groupByGrade(workspace.items);
  for(const grade of grades) {
    const button=textNode(document,'button',`Kelas ${grade} · Fase ${phaseFor(grade)} (${grouped[grade].length})`);
    button.type='button';button.dataset.grade=grade;button.setAttribute('aria-pressed',String(selectedGrade===grade));
    button.onclick=()=>{selectedGrade=grade;render(false);};classNav.append(button);
  }
  if(workspace.items.length&&!grouped[selectedGrade].length) $('items').append(textNode(document,'p','Belum ada paket yang dapat diakses untuk kelas ini.','card'));
  for (const row of grouped[selectedGrade]) {
    const card = textNode(document,'article','','card');
    card.append(textNode(document,'span',`${row.state} · versi ${row.version}`,'tag'),textNode(document,'h3',row.payload.title));
    const checklist=textNode(document,'ul');
    for(const [label,ready] of readiness(row)) checklist.append(textNode(document,'li',(ready?'✓ ':'○ ')+label));
    card.append(checklist);
    card.append(textNode(document,'p',`Kelas ${row.payload.grade} · Fase ${phaseFor(row.payload.grade)} · Paket awal; buka detail untuk isi lengkap.`));
    const controls = textNode(document,'div','','controls');
    const review=textNode(document,'button','Pratinjau / cetak paket privat'); review.type='button'; review.onclick=()=>showPreview(row); controls.append(review);
    const link=textNode(document,'a','Tautan telaah (tetap perlu login)'); link.href='/portal/edu/?item='+encodeURIComponent(row.id); controls.append(link);
    card.id='item-'+row.id;
    for (const action of actionsFor(row,workspace.roles,workspace.user_id)) {
      const button = textNode(document,'button',actionLabels[action]); button.type = 'button';
      button.onclick = () => {
        if (action === 'edit') {
          editing = row; $('editor-title').textContent = `Edit draft · versi ${row.version}`;
          for (const key of Object.keys(fields)) $('edit-form').elements[key].value = row.payload[key];
          fillCurriculum(row.curriculum??defaultCurriculum(),row.editorial_notes||'');
          $('editor').hidden = false; $('editor').scrollIntoView(); $('edit-form').elements.title.focus(); return;
        }
        run(async () => {
          if (!actionsFor(row,workspace.roles,workspace.user_id).includes(action)) throw Error('Aksi tidak lagi tersedia. Muat ulang.');
          if (['submit','approve','publish'].includes(action) && !validatePayload(row.payload,true).valid) throw Error('Semua kolom termasuk penulis, sumber dan hak penggunaan harus bermakna. Edit draft sebelum diajukan.');
          if (['submit','approve','publish'].includes(action)) {
            const checked=validateCurriculum(row.curriculum,row.payload.grade,true);
            if(!checked.valid) throw Error(Object.values(checked.errors).join(' '));
          }
          if (action === 'approve' && !confirm('Saya telah memeriksa tujuan, langkah, asesmen, adaptasi, atribusi sumber, penulis, CP/konteks kurikulum serta bukti izin/lisensi. Setujui versi ini?')) return;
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
  const target = new URLSearchParams(location.search).get('item');
  if (openTarget && target && isUUID(target)) {
    const row=workspace.items.find(row=>row.id===target);
    if(row) showPreview(row);
    else message('Paket tidak tersedia untuk akun ini atau tidak ditemukan. Tautan tidak memberikan akses tambahan.');
  }
}
async function load() {
  // Do not retain a stale editor/version after refresh or an access failure.
  closePreview();
  workspace = null; editing = null; $('editor').hidden = true; $('edit-form').reset(); $('items').replaceChildren();
  $('items').setAttribute('aria-busy','true'); message('Memuat ruang kerja Edu…');
  try {
    workspace = parseWorkspace(await api.rpc('edu_workspace'));
    $('auth').hidden = true; $('workspace').hidden = false; $('logout').hidden = false;
    message('Ruang kerja dimuat. Draft tetap privat sampai publikasi dikonfirmasi.'); render();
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
    const checked = validatePayload(Object.fromEntries(Object.keys(fields).map(key=>[key,event.target.elements[key].value])));
    if (!checked.valid) throw Error(Object.entries(checked.errors).map(([key,value]) => `${fields[key] || key}: ${value}`).join(' '));
    const curriculum=validateCurriculum(readCurriculum(),checked.data.grade);
    if(!curriculum.valid) throw Error(Object.values(curriculum.errors).join(' '));
    const id = await api.rpc('edu_save_curriculum',{p_id:editing?.id || null,p_version:editing?.version || 0,p_payload:checked.data,p_curriculum:curriculum.data,p_editorial_notes:notes.value.trim()});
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
