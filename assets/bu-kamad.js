import {answer} from './bu-kamad-engine.js';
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
 const disclaimer=el('div',null,'bk-disclaimer');disclaimer.append(el('span','Saya asisten virtual berbasis AI, bukan Kepala Madrasah yang sebenarnya. Silakan tanyakan informasi umum madrasah.'));
 const warning=el('span',' Jangan kirim data pribadi atau rahasia. Pesan dikirim ke layanan AI; riwayat di memori tab, dihapus setelah 15 menit tidak aktif.');
 const messages=el('div',null,'bk-messages');messages.id='bkMessages';const scroll=messages;
 const greeting=()=>messages.append(el('div','Assalamu’alaikum! Ada yang bisa saya bantu terkait MI Muhammadiyah Redisari?','bk-bubble bk-bot'));
 const status=el('p',null,'bk-sr');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const reset=el('button','Hapus percakapan','bk-reset');reset.type='button';
 const form=el('form',null,'bk-form'),input=el('input');input.id='bkInput';input.maxLength=limits.input;input.placeholder='Tulis pertanyaan…';input.setAttribute('aria-label','Pesan tanpa data pribadi');input.autocomplete='off';input.setAttribute('autocapitalize','sentences');
 const send=el('button','Kirim');send.type='submit';form.append(input,send);
 disclaimer.append(warning,reset);greeting();panel.append(head,disclaimer,messages,form,mode,status);root.append(launcher,panel);
 let history=[],controller=null,generation=0,expiry;
 function touch(){clearTimeout(expiry);expiry=setTimeout(()=>clear('Percakapan kedaluwarsa dan dihapus.'),limits.expiry);}
 function bubble(text,cls='bk-bot'){const n=el('p',text,'bk-bubble '+cls);messages.append(n);while(messages.children.length>18)messages.firstElementChild.remove();scroll.scrollTop=scroll.scrollHeight;return n;}
 function clear(label='Percakapan dihapus.'){generation++;controller?.abort();controller=null;history=[];clearTimeout(expiry);messages.replaceChildren();input.value='';send.disabled=false;mode.textContent='AI generatif · siap terhubung';status.textContent=label;}
 async function query(value){const q=value.trim();if(!q||send.disabled)return;if(isSensitive(q)){bubble(sensitiveNotice);input.value='';return;}if(q.length>limits.input)return;
  touch();const id=++generation;controller=new AbortController();const active=controller;send.disabled=true;input.value='';bubble(q,'bk-user');const wait=bubble('Bu Kamad AI sedang mengetik…');mode.textContent='Menghubungkan AI…';
  const pending=boundedHistory([...history,{role:'user',content:q}]);const timer=setTimeout(()=>active.abort(),limits.timeout);
  try{const config=await fetch('/supabase-config.js',{signal:active.signal});if(!config.ok)throw Error('config');const text=await config.text();const key=text.match(/sb_publishable_[A-Za-z0-9_-]+/)?.[0];if(!key)throw Error('config');
   const response=await fetch('https://tlouagpcnbqatvliwhwb.supabase.co/functions/v1/bu-kamad-ai',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({messages:pending}),signal:active.signal});const data=await response.json();if(!response.ok||typeof data.reply!=='string'||!data.reply.trim()||data.reply.length>limits.assistant)throw Error('service');if(id!==generation)return;
   if(isSensitive(data.reply)){wait.textContent='Jawaban ditahan karena mungkin memuat informasi sensitif. Silakan tanyakan kembali secara umum.';mode.textContent='Jawaban dibatasi demi privasi';return;}
   wait.textContent=data.reply;history=[...pending,{role:'assistant',content:data.reply}];mode.textContent=data.mode==='guardrail'?'Batas layanan publik':'AI online · '+(data.provider||'layanan generatif');status.textContent='Jawaban tersedia.';
  }catch{if(id!==generation)return;const result=answer(q);wait.textContent='Referensi lokal — AI belum terhubung. '+result.text;const links=el('div',null,'bk-links');for(const [label,url]of result.links){if(!safeURL(url))continue;const a=el('a',label+' →');a.href=url;links.append(a);}wait.append(links);mode.textContent='Fallback lokal · bukan jawaban AI';status.textContent='Koneksi AI gagal. Anda dapat mengirim ulang pesan untuk mencoba lagi.';
  }finally{clearTimeout(timer);if(id===generation){controller=null;send.disabled=false;input.focus({preventScroll:true});scroll.scrollTop=scroll.scrollHeight;touch();}}
 }
 function viewport(){if(!window.visualViewport)return;root.style.setProperty('--bk-vh',visualViewport.height+'px');root.style.setProperty('--bk-lift',Math.max(0,innerHeight-visualViewport.height-visualViewport.offsetTop)+'px');}
 function setOpen(open){panel.hidden=!open;launcher.setAttribute('aria-expanded',String(open));launcher.setAttribute('aria-label',open?'Tutup Bu Kamad AI':'Buka Bu Kamad AI');if(open){viewport();input.focus({preventScroll:true});}else launcher.focus({preventScroll:true});}
 launcher.onclick=()=>setOpen(panel.hidden);close.onclick=()=>setOpen(false);root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();setOpen(false);}});
 form.onsubmit=e=>{e.preventDefault();query(input.value);};reset.onclick=()=>{clear();input.focus({preventScroll:true});};window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);window.addEventListener('pagehide',()=>clear());
}
