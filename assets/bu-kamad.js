import {answer,isSensitive} from './bu-kamad-engine.js';
import {provenance,safeURL,classRoute} from './bu-kamad-knowledge.js';
const root=document.getElementById('buKamadWidget');
if(root&&!root.dataset.ready){
 root.dataset.ready='true';
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const launcher=el('button',null,'bk-launcher');launcher.id='bkLauncher';launcher.type='button';launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-controls','bkPanel');launcher.setAttribute('aria-label','Buka Bu Kamad AI');
 const avatar=el('img');avatar.src='/assets/bu-kamad-ai.png';avatar.alt='';avatar.width=44;avatar.height=44;
 const brand=el('span');brand.append(el('b','Bu Kamad AI'),el('small','Bantuan layanan madrasah'));launcher.append(avatar,brand);
 const panel=el('section',null,'bk-panel');panel.id='bkPanel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','bkTitle');panel.setAttribute('aria-describedby','bkMode');
 const head=el('div',null,'bk-head'),heading=el('div'),title=el('b','Bu Kamad AI');title.id='bkTitle';heading.append(title,el('small','Asisten digital · bukan Kepala Madrasah'));
 const close=el('button','×');close.type='button';close.setAttribute('aria-label','Tutup bantuan');head.append(avatar.cloneNode(),heading,close);
 const scroll=el('div',null,'bk-scroll'),mode=el('p',provenance.mode,'bk-mode');mode.id='bkMode';
 const warning=el('p','Jangan kirim identitas anak, kontak, sandi, OTP atau NIK. Percakapan hanya di memori tab; tidak dikirim/disimpan oleh asisten.','bk-warning');
 const suggestions=el('div',null,'bk-suggestions');suggestions.setAttribute('aria-label','Pintasan kebutuhan, bukan hak akses');
 const messages=el('div');messages.id='bkMessages';
 const status=el('p',null,'bk-sr');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
 const reset=el('button','Hapus percakapan','bk-reset');reset.type='button';
 const form=el('form',null,'bk-form'),input=el('input');input.id='bkInput';input.maxLength=500;input.placeholder='Tanya layanan…';input.setAttribute('aria-label','Pertanyaan tanpa data pribadi');input.autocomplete='off';input.setAttribute('autocapitalize','sentences');
 const send=el('button','Cari');send.type='submit';form.append(input,send);
 scroll.append(mode,el('p','Assalamu’alaikum. Pilih kebutuhan atau tulis pertanyaan singkat.'),warning,suggestions,messages,reset,status);panel.append(head,scroll,form);root.append(launcher,panel);
 function link(label,url){const safe=safeURL(url);if(!safe)return null;const a=el('a',label+' →');a.href=safe;return a;}
 function show(result){
  const card=el('article',null,'bk-bubble');card.append(el('h3',result.title),el('p',result.text));
  const links=el('div',null,'bk-links');for(const [label,url]of result.links){const a=link(label,url);if(a)links.append(a);}card.append(links);
  if(result.id==='teacher'){
   const field=el('div',null,'bk-class'),label=el('label','Pilih kelas (filter ruang privat)'),select=el('select');select.setAttribute('aria-label','Kelas bahan ajar');
   for(let g=1;g<=6;g++){const option=el('option','Kelas '+g);option.value=String(g);select.append(option);}
   const a=link('Buka kelas 1 · perlu login',classRoute(1));select.onchange=()=>{a.href=classRoute(select.value);a.textContent='Buka kelas '+select.value+' · perlu login →';};label.append(select);field.append(label,a);card.append(field);
  }
  if(result.links.length)card.append(el('p','Sumber: tautan di atas · Diperiksa '+provenance.checked+'. '+(result.id==='sources'?'Bukti Edu: 6 Desember 2026. ': '')+'Informasi dapat berubah; bukan keputusan resmi.','bk-source'));
  messages.append(card);while(messages.children.length>16)messages.firstElementChild.remove();scroll.scrollTop=scroll.scrollHeight;status.textContent=result.title+'. Jawaban tersedia di percakapan.';
 }
 function query(value){if(!value.trim())return;const result=answer(value);input.value='';if(!isSensitive(value))messages.append(el('p',value.slice(0,500),'bk-bubble bk-user'));show(result);}
 for(const [label,q]of [['Orang tua','orang tua'],['Guru','guru'],['Pengunjung','kunjungan'],['PPDB','ppdb'],['Lupa sandi','lupa sandi'],['Sumber KBC','sumber kbc']]){const b=el('button',label);b.type='button';b.onclick=()=>query(q);suggestions.append(b);}
 function viewport(){if(!window.visualViewport)return;root.style.setProperty('--bk-vh',visualViewport.height+'px');root.style.setProperty('--bk-top',visualViewport.offsetTop+12+'px');}
 function setOpen(open){panel.hidden=!open;launcher.hidden=open;launcher.setAttribute('aria-expanded',String(open));if(open){viewport();input.focus({preventScroll:true});}else launcher.focus({preventScroll:true});}
 launcher.onclick=()=>setOpen(true);close.onclick=()=>setOpen(false);
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setOpen(false);}});
 form.onsubmit=e=>{e.preventDefault();query(input.value);};
 reset.onclick=()=>{messages.replaceChildren();input.value='';status.textContent='Percakapan dihapus.';input.focus({preventScroll:true});scroll.scrollTop=0;};
 window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);
 window.addEventListener('pagehide',()=>{messages.replaceChildren();input.value='';});
}
