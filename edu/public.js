import {choices,filterItems,detailURL,readDetailID,publicRecords,textNode,renderPayload} from './core.js';
import {createAPI} from './api.js';
import {renderCurriculum,validateCurriculum} from './curriculum.js';
const $ = id => document.getElementById(id);
const api = createAPI(window.MIM_PORTAL_CONFIG);
const detail = !!$('material');
let items = [];
function render() {
  const rows = filterItems(items,Object.fromEntries(['search','grade','theme','kind','phase','subject'].map(key => [key,$(key).value])));
  $('items').replaceChildren();
  for (const row of rows) {
    const card = textNode(document,'article','','card');
    const link = textNode(document,'a',row.payload.title); link.href = detailURL(row.id,location.origin);
    const heading = document.createElement('h3'); heading.append(link);
    card.append(textNode(document,'span',`Kelas ${row.payload.grade} · ${row.payload.kind}`,'tag'),heading,textNode(document,'p',row.payload.objectives.slice(0,220),'plain'),textNode(document,'p',`${row.payload.author} · ${row.payload.theme}`));
    $('items').append(card);
  }
  $('message').textContent = items.length ? `${rows.length} dari ${items.length} materi terbit sesuai filter.${rows.length ? '' : ' Ubah filter atau jelajahi sumber resmi eksternal.'}` : 'Belum ada materi terbit. Paket ajar MIM menunggu telaah; draft tetap privat. Gunakan sumber resmi eksternal melalui tautan di bawah.';
}
if (!detail) {
  for (const key of ['grade','theme','kind']) for (const value of choices[key]) { const option = textNode(document,'option',value); option.value = value; $(key).append(option); }
  for (const key of ['search','grade','theme','kind','phase','subject']) $(key).addEventListener(key === 'search' ? 'input' : 'change',render);
}
async function load() {
  $('retry').disabled = true; $('message').textContent = 'Memuat materi terbit…';
  if (detail) $('material').hidden = true;
  else { items = []; $('items').replaceChildren(); $('items').setAttribute('aria-busy','true'); }
  try {
    const id = detail ? readDetailID(location.search) : null;
    if (detail && !id) throw Error('ID materi tidak valid. Kembali ke katalog untuk memilih materi.');
    if (!api.configured) { $('message').textContent = 'Katalog belum terhubung ke backend. Belum ada materi yang dapat ditampilkan; menunggu review dan publikasi.'; return; }
    items = publicRecords(await api.rpc('edu_catalog'));
    if (items.some(row=>!validateCurriculum(row.curriculum,row.payload.grade).valid)) throw Error('Metadata publik tidak valid.');
    if (!detail) {
      $('subject').replaceChildren(textNode(document,'option','Semua bidang'));
      $('subject').firstChild.value='';
      for(const subject of [...new Set(items.map(row=>row.curriculum?.subject).filter(Boolean))].sort()) {const option=textNode(document,'option',subject); option.value=subject; $('subject').append(option);}
      render(); return;
    }
    const row = items.find(item => item.id === id);
    if (!row) throw Error('Materi tidak ditemukan atau tidak lagi diterbitkan.');
    $('title').textContent = row.payload.title; document.title = row.payload.title + ' · Edu Hub';
    $('meta').textContent = `Versi ${row.version} telah direview · Terbit ${new Date(row.published_at).toLocaleDateString('id-ID')} · ${row.payload.author} · Identitas reviewer tersimpan dalam audit privat, tidak ditampilkan publik.`;
    $('content').replaceChildren(renderCurriculum(document,row.curriculum),renderPayload(document,row.payload));
    $('material').hidden = false; $('message').textContent = 'Materi terbit. Periksa kecocokan untuk kelas Anda.';
    $('print').onclick = () => window.print();
    $('share').onclick = async () => {
      const url = detailURL(row.id,location.origin);
      try {
        if (navigator.share) await navigator.share({title:row.payload.title,url});
        else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(url); $('message').textContent = 'Tautan materi disalin.'; }
        else $('share-link').textContent = url;
      } catch (error) { if (error.name !== 'AbortError') { $('share-link').textContent = url; $('message').textContent = 'Salin tautan berikut secara manual.'; } }
    };
  } catch (error) { $('message').textContent = error.message; }
  finally { $('retry').disabled = false; if (!detail) $('items').setAttribute('aria-busy','false'); }
}
$('retry').onclick = load;
window.addEventListener('offline',() => { $('message').textContent = 'Anda offline. Tampilan yang sudah dimuat mungkin tidak mutakhir. Sambungkan lalu muat ulang.'; });
load();
