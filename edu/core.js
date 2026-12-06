export const fields = Object.freeze({title:'Judul',objectives:'Tujuan pembelajaran',grade:'Kelas',theme:'Tema',kind:'Jenis',tools:'Alat dan bahan',steps:'Langkah pembelajaran',assessment:'Asesmen',adaptation:'Adaptasi kebutuhan murid',sources:'Sumber dan atribusi publik (bukan dokumen izin privat)',author:'Penulis',license:'Lisensi'});
export const choices = Object.freeze({grade:['1','2','3','4','5','6'],theme:['literasi-numerasi','akhlak','pembelajaran-aktif'],kind:['sumber-ajar','praktik-baik'],license:['izin-tertulis','CC-BY-4.0','CC-BY-SA-4.0','CC0-1.0']});
export const isUUID = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function validatePayload(input, complete = false) {
  const errors = {}, data = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {data,errors:{payload:'Payload harus objek.'},valid:false};
  if (Object.keys(input).some(key => !Object.hasOwn(fields,key))) errors.payload = 'Kunci payload tidak dikenal.';
  for (const key of Object.keys(fields)) {
    const value = input[key];
    if (typeof value !== 'string') { errors[key] = 'Harus berupa teks biasa.'; continue; }
    data[key] = value.trim();
    if (value.length > (key === 'title' ? 180 : 10000)) errors[key] = 'Teks terlalu panjang.';
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) errors[key] = 'Karakter kontrol tidak diizinkan.';
    if (choices[key] && !choices[key].includes(data[key]) && !(key === 'license' && !complete && !data[key])) errors[key] = 'Pilih nilai yang tersedia.';
    if (complete && (!/[\p{L}\p{N}]/u.test(data[key]) || (!choices[key] && data[key].length < 3))) errors[key] = 'Lengkapi dengan informasi bermakna, bukan tanda atau isian kosong.';
  }
  if (!data.title) errors.title = 'Judul wajib diisi untuk menyimpan draft.';
  return {data,errors,valid:Object.keys(errors).length === 0};
}
export function filterItems(items, {search='',grade='',theme='',kind='',phase='',subject=''} = {}) {
  const query = search.trim().toLocaleLowerCase('id-ID');
  return items.filter(({payload:p,curriculum:c}) => (!phase || c?.phase === phase) && (!subject || c?.subject === subject) && (!grade || p.grade === grade) && (!theme || p.theme === theme) && (!kind || p.kind === kind) && (!query || Object.values(p).join(' ').toLocaleLowerCase('id-ID').includes(query)));
}
export function detailURL(id, origin) {
  if (!isUUID(id)) throw Error('ID materi tidak valid.');
  const base = new URL(origin);
  if (!['https:','http:'].includes(base.protocol)) throw Error('Origin tidak valid.');
  return new URL('/edu/detail.html?id=' + encodeURIComponent(id),base.origin).href;
}
export function readDetailID(search) {
  const params = new URLSearchParams(search);
  return params.getAll('id').length === 1 && isUUID(params.get('id')) ? params.get('id') : null;
}
export function consumeAuthCallback(location, history) {
  const hash = new URLSearchParams(location.hash.slice(1));
  const authKeys = ['access_token','refresh_token','expires_in','expires_at','token_type','type','error','error_code','error_description'];
  if (!authKeys.some(key => hash.has(key))) return null;
  // Strip before validation, networking or error reporting; never reflect tokens/errors.
  history.replaceState(null,'',location.pathname + location.search);
  if (authKeys.some(key => hash.getAll(key).length > 1) || hash.has('error') || hash.has('error_code')) throw Error('Callback autentikasi tidak valid. Silakan masuk dengan kata sandi existing.');
  if (['invite','recovery'].includes(hash.get('type'))) throw Error('Undangan atau pemulihan akun harus diselesaikan melalui portal autentikasi asal. Edu tidak mengubah kata sandi.');
  const access_token = hash.get('access_token'), refresh_token = hash.get('refresh_token');
  const expires = Number(hash.get('expires_in'));
  if (!access_token || !refresh_token || !Number.isFinite(expires) || expires <= 0 || expires > 604800 || /[\s\u0000-\u001f]/.test(access_token + refresh_token)) throw Error('Callback autentikasi tidak lengkap. Silakan masuk kembali.');
  return {access_token,refresh_token,expires_in:expires};
}
export function publicRecords(value) {
  if (!Array.isArray(value)) throw Error('Respons katalog tidak valid.');
  return value.map(row => {
    if (!isUUID(row?.id) || !Number.isInteger(row.version) || row.version < 1 || !row.published_at || !Number.isFinite(Date.parse(row.published_at)) || !validatePayload(row.payload,true).valid) throw Error('Materi publik belum memenuhi kontrak.');
    return {id:row.id,version:row.version,payload:row.payload,published_at:row.published_at,...(row.curriculum ? {curriculum:row.curriculum} : {})};
  });
}
export function textNode(doc, tag, text, className) {
  const node = doc.createElement(tag); node.textContent = text;
  if (className) node.className = className;
  return node;
}
export function renderPayload(doc, payload) {
  const fragment = doc.createDocumentFragment();
  for (const [key,label] of Object.entries(fields)) {
    const section = doc.createElement('section');
    section.append(textNode(doc,'h2',label),textNode(doc,'p',payload[key] || 'Belum diisi','plain'));
    fragment.append(section);
  }
  return fragment;
}
export function actionsFor(row, roles, userID) {
  const own = row.author_id === userID;
  const actions = [];
  if (own && roles.includes('edu_author') && ['draft','withdrawn'].includes(row.state)) actions.push('edit','submit');
  if (roles.includes('edu_reviewer') && !own && row.state === 'submitted') actions.push('approve');
  if (roles.includes('edu_publisher') && row.state === 'approved' && row.reviewed_version === row.version && row.reviewer_id && row.reviewer_id !== row.author_id) actions.push('publish');
  if ((own && roles.includes('edu_author') && ['submitted','approved'].includes(row.state)) || (roles.includes('edu_publisher') && row.state === 'published')) actions.push('withdraw');
  return actions;
}
