import {kinds} from './model.js';
import {catalogue} from './catalog.js';
import {requestCatalogDraft} from './catalog-start.js';
import {recoverPayload,recoveryTarget,recoveryLeaves} from './recovery.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

export function appendRecoverySource(root,recovery){
 const panel=document.createElement('details');panel.id='recovery-source';panel.className='panel no-print';
 const summary=document.createElement('summary');summary.textContent='Data asli & laporan pemulihan lokal (tidak ikut disimpan)';panel.append(summary);
 const p=document.createElement('p');p.textContent=recovery.pending?'Data sumber belum dipetakan. Pilih template dan penugasan untuk membuat draf baru.':recovery.mapped.length?'Jalur teks disalin: '+recovery.mapped.join(', '):'Tidak ada isi yang dipulihkan. Ini draf baru kosong.';panel.append(p);
 const report=document.createElement('p');report.textContent='Tidak dipetakan / perlu pemeriksaan manual: '+recovery.unmapped.map(x=>x.path+' ('+(x.value===null?'null':Array.isArray(x.value)?'array':typeof x.value)+')').join(', ')+'. Identitas menggunakan penugasan terpilih. Nilai non-teks tidak dikonversi; teks yang tidak cocok tetap utuh di data asli.';panel.append(report);
 const pre=document.createElement('pre');pre.textContent=JSON.stringify(recovery.source,null,2);panel.append(pre);root.append(panel);
}
export function mountRecovery({root,row,workspace,onOpen,onBack,onIdentity}){
 root.innerHTML='<h2>Pemulihan dokumen</h2><p class="warning">Dokumen ini tidak sesuai kontrak editor. Sumber tidak akan ditimpa. Pilih template dan penugasan untuk membuat DRAF BARU; periksa hasil pemetaan sebelum menyimpan. Tidak ada pengiriman data, AI, atau penyimpanan otomatis. Data asli hanya tersedia lokal selama tampilan ini terbuka; dokumen sumber tetap di Pustaka.</p><label>Template draf baru<select id="recovery-template">'+Object.entries(kinds).map(([k,v])=>'<option value="legacy:'+k+'">Format adaptif · '+esc(v)+'</option>').join('')+catalogue.map(d=>'<option value="'+d.id+'">Katalog · '+esc(d.title)+'</option>').join('')+'</select></label><p>Format adaptif hanya menyalin field teks dengan nama sama. Katalog hanya menyalin judul, isian dan sel teks yang sesuai template; identitas sumber, kolom tambahan, nilai non-teks dan nilai di luar kontrak tidak disalin. Semua tetap dapat diperiksa di data asli.</p><label>Penugasan<select id="recovery-assignment">'+workspace.assignments.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.payload?.label||a.payload?.subject||'Penugasan')+'</option>').join('')+'</select></label><button type="button" id="recovery-create">Buat DRAF BARU di editor</button><button type="button" id="recovery-identity">Kelola profil & penugasan</button><button type="button" id="recovery-back">Kembali ke pustaka</button><div id="recovery-setup" role="status"></div>';
 const $=s=>root.querySelector(s),source=structuredClone(row);
 const catalogSource=row.payload&&typeof row.payload==='object'&&(Object.hasOwn(row.payload,'template_id')||Object.hasOwn(row.payload,'template_version'));
 if(catalogSource)$('#recovery-template').value=catalogue.some(d=>d.id===row.payload.template_id)?row.payload.template_id:catalogue[0].id;
 else if(row.payload&&Object.hasOwn(kinds,row.payload.kind))$('#recovery-template').value='legacy:'+row.payload.kind;
 if(workspace.assignments.some(a=>a.id===row.assignment_id))$('#recovery-assignment').value=row.assignment_id;
 appendRecoverySource(root,{source,pending:true,mapped:[],unmapped:recoveryLeaves(row.payload)});
 $('#recovery-back').onclick=onBack;$('#recovery-identity').onclick=onIdentity;
 const clear=()=>$('#recovery-setup').replaceChildren();$('#recovery-template').onchange=clear;$('#recovery-assignment').onchange=clear;
 $('#recovery-create').onclick=()=>{
  const id=$('#recovery-assignment').value,a=workspace.assignments.find(a=>a.id===id),profile=workspace.profiles.find(p=>p.id===a?.payload?.profile_id);
  if(!a||!profile){$('#recovery-setup').textContent='Lengkapi profil dan penugasan yang terhubung dahulu; data sumber tidak berubah.';return;}
  const ready=(target,assignment_id)=>{
   const result=recoverPayload(row.payload,target),recovery={source,...result};
   onOpen({version:0,assignment_id,payload:result.payload,recovery});
  };
  const template=$('#recovery-template').value;
  if(template.startsWith('legacy:'))ready(recoveryTarget(template.slice(7)),id);
  else requestCatalogDraft({root:$('#recovery-setup'),templateId:template,workspace,assignmentId:id,onReady:ready,onIdentity,onError:()=>{}});
 };
}
