// Platform editorial contract, not a claim of legally mandatory fields.
export const curriculumChoices = Object.freeze({phase:['A','B','C'],context:['intrakurikuler','kokurikuler','ekstrakurikuler','budaya-madrasah'],cp_status:['unverified','verified','not-mapped'],rights_status:['unverified','verified'],source_status:['unverified','verified'],panca_cinta:['allah-rasul','ilmu','diri-sesama','lingkungan','tanah-air'],dimensions:['keimanan','kewargaan','penalaran-kritis','kreativitas','kolaborasi','kemandirian','kesehatan','komunikasi']});
export const curriculumLabels = Object.freeze({phase:'Fase',subject:'Mata pelajaran / bidang',context:'Konteks kegiatan',cp_status:'Status pemetaan CP',cp_reference:'Nomor / judul dokumen CP',cp_version:'Versi / tahun CP',cp_element:'Elemen CP',cp_citation:'Halaman / bagian dan kutipan CP',cp_reason:'Alasan belum / tidak dipetakan ke CP',panca_cinta:'Panca Cinta (opsional)',dimensions:'Dimensi profil lulusan (opsional)',rights_status:'Pemeriksaan hak penggunaan',source_status:'Pemeriksaan sumber'});
export function defaultCurriculum() { return {schema_version:1,phase:'',subject:'',context:'',cp_status:'unverified',cp_reference:'',cp_version:'',cp_element:'',cp_citation:'',cp_reason:'',panca_cinta:[],dimensions:[],rights_status:'unverified',source_status:'unverified'}; }
export function validateCurriculum(value,grade,complete=false) {
  const data = value ?? defaultCurriculum(), errors = {};
  const keys = Object.keys(defaultCurriculum());
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).length !== keys.length || keys.some(k=>!Object.hasOwn(data,k))) return {data,errors:{curriculum:'Struktur metadata tidak valid.'},valid:false};
  if (data.schema_version !== 1) errors.schema_version = 'Versi kontrak tidak didukung.';
  for (const key of keys.filter(k=>k!=='schema_version')) {
    const v=data[key], choices=curriculumChoices[key];
    if (['panca_cinta','dimensions'].includes(key)) {
      if (!Array.isArray(v) || v.length>choices.length || new Set(v).size!==v.length || v.some(x=>!choices.includes(x))) errors[key]='Pilih nilai unik yang tersedia.';
    } else if (typeof v!=='string' || v.length>(key==='subject'?120:2000) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)) errors[key]='Teks tidak valid atau terlalu panjang.';
    else if (choices && !choices.includes(v) && !(['phase','context'].includes(key)&&v==='')) errors[key]='Pilihan tidak valid.';
  }
  if (data.phase && data.phase!==({'1':'A','2':'A','3':'B','4':'B','5':'C','6':'C'})[grade]) errors.phase='Fase harus sesuai kelas: A I–II, B III–IV, C V–VI.';
  if (data.cp_status==='verified' && ['cp_reference','cp_version','cp_element','cp_citation'].some(k=>typeof data[k]!=='string'||!data[k].trim())) errors.cp_status='CP terverifikasi membutuhkan dokumen, versi, elemen dan kutipan.';
  if (data.cp_status==='not-mapped' && (typeof data.cp_reason!=='string'||!data.cp_reason.trim())) errors.cp_reason='Jelaskan alasan materi tidak dipetakan ke CP.';
  if (complete) {
    for (const key of ['phase','subject','context']) if (typeof data[key]!=='string'||!data[key].trim()) errors[key]='Lengkapi sebelum pengajuan.';
    for (const key of ['rights_status','source_status']) if (data[key]!=='verified') errors[key]='Pemeriksaan editorial belum selesai.';
    if (data.cp_status==='unverified') errors.cp_status='Verifikasi pemetaan CP atau jelaskan bahwa materi tidak dipetakan; jangan mengarang pemetaan.';
  }
  return {data,errors,valid:!Object.keys(errors).length};
}
export function readiness(row) {
  const c=row.curriculum??defaultCurriculum();
  return [ ['Konteks fase, kelas dan bidang',!!c.phase&&!!c.subject.trim()&&!!c.context],['Sumber diperiksa',c.source_status==='verified'],['Hak penggunaan diperiksa',c.rights_status==='verified'],['CP ditelaah / tidak dipetakan dengan alasan',c.cp_status==='verified'||(c.cp_status==='not-mapped'&&!!c.cp_reason.trim())] ];
}
export function renderCurriculum(doc,value) {
  const c=value??defaultCurriculum(), section=doc.createElement('section'), h=doc.createElement('h2'); h.textContent='Konteks kurikulum'; section.append(h);
  for (const [key,label] of Object.entries(curriculumLabels)) {
    const p=doc.createElement('p'); const v=c[key]; p.textContent=label+': '+(Array.isArray(v)?v.join(', ')||'Tidak ditandai':v||'Belum diisi'); section.append(p);
  }
  return section;
}
