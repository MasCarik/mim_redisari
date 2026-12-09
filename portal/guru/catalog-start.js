import {createTemplate,profileFields,identityFields} from './catalog.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const assignmentKeys=['year','semester','grade','subject','group','label'];

// UI boundary only. The strict catalog contract is deliberately unchanged.
// Legacy fields are projected ONLY after the user reviews and confirms this form.
export function requestCatalogDraft({root,templateId,workspace,assignmentId,onReady,onIdentity,onError}) {
 const a=workspace.assignments.find(a=>a.id===assignmentId);
 const profile=workspace.profiles.find(p=>p.id===a?.payload?.profile_id);
 root.replaceChildren();
 if(!a||!profile){
  root.innerHTML='<p role="alert">Lengkapi profil dan penugasan milik Anda yang saling terhubung sebelum membuat draf katalog.</p><button type="button" data-catalog-identity>Kelola profil & penugasan</button>';
  root.querySelector('button').onclick=onIdentity;root.scrollIntoView({block:'nearest'});return;
 }
 try{const payload=createTemplate(templateId,a.payload,profile.payload);onReady(payload,a.id);return;}
 catch(error){
  // Never log private payloads or values. The validation path is safe and actionable.
  const path=/^validation: ([a-zA-Z0-9_.]+)$/.exec(error.message)?.[1];
  const fields=[...profileFields,...identityFields.filter(f=>assignmentKeys.includes(f.key))];
  root.innerHTML='<form class="panel" id="catalog-setup"><h3>Periksa identitas draf katalog</h3><p role="alert">Data profil / penugasan lama tidak sesuai kontrak katalog'+(path?' ('+esc(path)+')':'')+'. Kelas tidak ditebak atau dikonversi otomatis. Pilih kelas 1–6 secara eksplisit. Perubahan di sini hanya untuk draf baru; profil, penugasan dan dokumen lama tidak diubah.</p><p>Kolom tambahan di luar identitas katalog tidak disalin setelah konfirmasi. Nilai bukan teks ditampilkan kosong dan perlu diperiksa. Nilai panjang tidak dipotong otomatis.</p><div class="grid">'+fields.map(f=>{
   const source=assignmentKeys.includes(f.key)?a.payload:profile.payload,value=typeof source?.[f.key]==='string'?source[f.key]:'';
   return '<label>'+esc(f.label)+(f.options?'<select name="'+f.key+'" required><option value="">Pilih kelas</option>'+f.options.map(v=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+v+'</option>').join('')+'</select>':'<input name="'+f.key+'" maxlength="'+f.maxLength+'" value="'+esc(value)+'">')+'</label>';
  }).join('')+'</div><label><input type="checkbox" name="confirmed" required> Saya telah memeriksa identitas draf, termasuk kelas dan kolom tambahan yang tidak disalin.</label><p data-setup-error role="alert"></p><button type="submit">Buka draf katalog</button><button type="button" data-catalog-identity>Kelola profil & penugasan</button></form>';
  const form=root.querySelector('form');form.querySelector('[data-catalog-identity]').onclick=onIdentity;
  form.onsubmit=event=>{event.preventDefault();if(!form.reportValidity())return;
   try{const data=new FormData(form),p=Object.fromEntries(profileFields.map(f=>[f.key,data.get(f.key)])),assignment=Object.fromEntries(assignmentKeys.map(k=>[k,data.get(k)]));const payload=createTemplate(templateId,assignment,p);onReady(payload,a.id);}
   catch(e){form.querySelector('[data-setup-error]').textContent='Identitas belum valid. Periksa batas panjang dan karakter kolom: '+(e.message?.startsWith('validation: ')?e.message.slice(12):'isian katalog');onError?.(e);}
  };
  root.scrollIntoView({block:'nearest'});
 }
}
