import {answer} from './bu-kamad-engine.js';
import {downloadWord} from './bu-kamad-word.js';
import {safeURL} from './bu-kamad-knowledge.js';
import {limits,isSensitive,sensitiveNotice,boundedHistory} from './bu-kamad-policy.js';
const root=document.getElementById('buKamadWidget');
if(root&&!root.dataset.ready){
 root.dataset.ready='true';
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const launcher=el('button',null,'bk-launcher');launcher.id='bkLauncher';launcher.type='button';launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-controls','bkPanel');launcher.setAttribute('aria-label','Buka Bu Kamad AI');
 const avatar=el('img');avatar.src='/assets/bu-kamad-ai.png';avatar.alt='';avatar.width=44;avatar.height=44;
 const brand=el('span');brand.append(el('b','Bu Kamad AI'),el('small','Tanya seputar madrasah'));launcher.append(avatar,brand,el('i','✦'));
 const panel=el('section',null,'bk-panel');panel.id='bkPanel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-labelledby','bkTitle');panel.setAttribute('aria-describedby','bkMode');
 const head=el('div',null,'bk-head'),heading=el('div'),title=el('b','Bu Kamad AI');title.id='bkTitle';heading.append(title,el('small','Asisten virtual MI Muhammadiyah Redisari'));
 const close=el('button','×');close.type='button';close.setAttribute('aria-label','Tutup bantuan');head.append(avatar.cloneNode(),heading,close);
 const mode=el('p','AI generatif · siap terhubung','bk-sr');mode.id='bkMode';mode.setAttribute('role','status');mode.setAttribute('aria-live','polite');
 const messages=el('div',null,'bk-messages');messages.id='bkMessages';const scroll=messages;
 const greeting=()=>messages.append(el('div','Assalamu’alaikum! Ada yang bisa saya bantu terkait MI Muhammadiyah Redisari?','bk-bubble bk-bot'));
 const status=el('p',null,'bk-sr');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const reset=el('button','Hapus percakapan','bk-reset');reset.type='button';
 const form=el('form',null,'bk-form'),input=el('input');input.id='bkInput';input.maxLength=limits.input;input.placeholder='Tulis pertanyaan…';input.setAttribute('aria-label','Pesan tanpa data pribadi');input.autocomplete='off';input.setAttribute('autocapitalize','sentences');
 const send=el('button','Kirim');send.type='submit';form.append(input,send);
 greeting();panel.append(head,messages,reset,form,mode,status);root.append(launcher,panel);
 let history=[],controller=null,generation=0,expiry,pendingTurn=null,material=null,continuations=0;
 const retry=el('button','Coba ulang','bk-action'),more=el('button','Lanjutkan','bk-action'),word=el('button','Unduh Word','bk-action');
 for(const button of [retry,more,word]){button.type='button';button.hidden=true;}
 function controls(){retry.hidden=!pendingTurn;more.hidden=!material?.continuable||continuations>=2;word.hidden=!material;}
 function exportMaterial(){if(!material||controller)return;try{downloadWord(material);status.textContent='Word draf diunduh dari materi jawaban, tanpa riwayat pribadi.';}catch{status.textContent='Materi belum dapat diunduh dengan aman.';}}
 function touch(){clearTimeout(expiry);expiry=setTimeout(()=>clear('Percakapan kedaluwarsa dan dihapus.'),limits.expiry);}
 function bubble(text,cls='bk-bot'){const n=el('p',text,'bk-bubble '+cls);messages.append(n);while(messages.children.length>18)messages.firstElementChild.remove();scroll.scrollTop=scroll.scrollHeight;return n;}
 function clear(label='Percakapan dihapus.'){generation++;controller?.abort();controller=null;history=[];pendingTurn=null;material=null;continuations=0;controls();clearTimeout(expiry);messages.replaceChildren();input.value='';send.disabled=false;mode.textContent='AI generatif · siap terhubung';status.textContent=label;}
 async function query(value,resume=false){const q=value.trim();if(!q||send.disabled)return;if(isSensitive(q)){bubble(sensitiveNotice);input.value='';return;}if(q.length>limits.input)return;
 if(/^(?:(?:tolong|bisa|minta|buatkan|buat|unduh|download|simpan|jadikan|ubah|ke|format|file|dalam|word|docx|dokumen)\s*)+[.!?]?$/i.test(q)&&/word|docx/i.test(q)){input.value='';if(material){exportMaterial();bubble('Word draf diunduh dari materi terakhir; bukan seluruh percakapan.');}else bubble('Belum ada materi untuk diunduh. Minta materi dahulu, lalu gunakan Unduh Word.');return;}
 if(!resume){pendingTurn=null;continuations=/lanjutkan/i.test(q)?continuations:0;}
 controls();
  touch();const id=++generation;controller=new AbortController();const active=controller;send.disabled=true;input.value='';bubble(q,'bk-user');const wait=bubble('Bu Kamad AI sedang mengetik…');mode.textContent='Menghubungkan AI…';
  const pending=resume&&pendingTurn?pendingTurn.messages:boundedHistory([...history,{role:'user',content:q}]);const timer=setTimeout(()=>active.abort(),limits.timeout);
  let failureCategory='connection',retryable=true;
  if(!resume&&pending.length<history.length+1)bubble('Sebagian giliran paling lama tidak diteruskan karena batas konteks; jawaban tidak dipotong diam-diam. Tempel kembali soal penting bila diperlukan.');
  try{const config=await fetch('/supabase-config.js',{signal:active.signal});if(!config.ok)throw Error('config');const text=await config.text();const key=text.match(/sb_publishable_[A-Za-z0-9_-]+/)?.[0];if(!key)throw Error('config');
   const response=await fetch('https://tlouagpcnbqatvliwhwb.supabase.co/functions/v1/bu-kamad-ai',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({messages:pending}),signal:active.signal});const data=await response.json();failureCategory=data.category||(response.status===429?'rate-limit':response.status===400?'bad-request':'unavailable');retryable=data.retryable!==false&&response.status!==400;if(!response.ok||typeof data.reply!=='string'||!data.reply.trim()||data.reply.length>limits.assistant)throw Error('service');if(id!==generation)return;
   if(isSensitive(data.reply)){wait.textContent='Jawaban ditahan karena mungkin memuat informasi sensitif. Silakan tanyakan kembali secara umum.';mode.textContent='Jawaban dibatasi demi privasi';return;}
   wait.textContent=data.reply;history=[...pending,{role:'assistant',content:data.reply}];pendingTurn=null;
   if(data.mode!=='guardrail'&&data.finish!=='safety'){const append=/^Lanjutkan dari/i.test(q)&&material&&!data.math;material={text:append?(material.text+'\n\n'+data.reply):data.reply,complete:data.complete===true,continuable:data.continuable===true};if(material.text.length>limits.assistant*3)material={text:data.reply,complete:false,continuable:false};wait.append(word);if(material.continuable&&continuations<2)wait.append(more);}
   controls();mode.textContent=data.mode==='guardrail'?'Batas layanan publik':data.complete===false?'AI · jawaban belum lengkap':'AI online · '+(data.provider||'layanan generatif');status.textContent=data.complete===false?'Materi belum lengkap. Lanjutan hanya atas permintaan, maksimal dua kali.':'Jawaban tersedia.';
  }catch{if(id!==generation)return;pendingTurn=retryable?{q,messages:pending}:null;
   const reason=active.signal.aborted?'Waktu tunggu koneksi habis.':failureCategory==='rate-limit'?'Batas permintaan layanan tercapai; tunggu sebelum mencoba ulang.':failureCategory==='timeout'?'Penyedia melewati batas waktu.':failureCategory==='bad-request'?'Format permintaan ditolak. Ringkas atau ubah pesan.':'Layanan AI belum dapat menjawab; penyebab koneksi atau ketersediaan belum dapat dipastikan.';
   wait.textContent=reason+' Konteks sebelumnya tetap dipertahankan; belum ada jawaban untuk pesan ini.';
   if(/ppdb|pendaftaran|visi madrasah|fasilitas madrasah|portal|lupa (?:sandi|password)|login|galeri madrasah/i.test(q)){const result=answer(q);if(!['unknown','boundary','length','sensitive'].includes(result.id)){wait.append(el('p','Referensi lokal — AI belum terhubung. '+result.text));const links=el('div',null,'bk-links');for(const [label,url]of result.links){if(!safeURL(url))continue;const a=el('a',label+' →');a.href=url;links.append(a);}wait.append(links);mode.textContent='Fallback lokal · bukan jawaban AI';}else mode.textContent='AI belum tersedia';}else mode.textContent='AI belum tersedia';
   if(pendingTurn)wait.append(retry);controls();status.textContent=reason;
  }finally{clearTimeout(timer);if(id===generation){controller=null;send.disabled=false;input.focus({preventScroll:true});scroll.scrollTop=scroll.scrollHeight;touch();}}
 }
 retry.onclick=()=>{if(pendingTurn)query(pendingTurn.q,true);};
 more.onclick=()=>{if(!material?.continuable||continuations>=2||controller)return;continuations++;query('Lanjutkan dari bagian terakhir yang belum selesai, pertahankan nomor dan konteks tanpa mengulang. Jika data soal terstruktur terputus, tulis ulang paket lengkap yang sama.');};
 word.onclick=exportMaterial;
 function viewport(){if(!window.visualViewport)return;root.style.setProperty('--bk-vh',visualViewport.height+'px');root.style.setProperty('--bk-lift',Math.max(0,innerHeight-visualViewport.height-visualViewport.offsetTop)+'px');}
 function setOpen(open){panel.hidden=!open;launcher.setAttribute('aria-expanded',String(open));launcher.setAttribute('aria-label',open?'Tutup Bu Kamad AI':'Buka Bu Kamad AI');if(open){viewport();input.focus({preventScroll:true});}else launcher.focus({preventScroll:true});}
 launcher.onclick=()=>setOpen(panel.hidden);close.onclick=()=>setOpen(false);root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();setOpen(false);}});
 form.onsubmit=e=>{e.preventDefault();query(input.value);};reset.onclick=()=>{clear();input.focus({preventScroll:true});};window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);window.addEventListener('pagehide',()=>clear());
}
