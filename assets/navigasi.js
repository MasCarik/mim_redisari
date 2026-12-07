/* No authentication changes: public navigation only. */
(() => {
 const header=document.querySelector('.site-header');
 const button=document.getElementById('menuBtn');
 const nav=document.getElementById('mainNav');
 if(!header||!button||!nav)return;
 header.classList.add('nav-enhanced');
 // One behavior for home and every public school header.
 const close=()=>{nav.classList.remove('open');button.setAttribute('aria-expanded','false');button.setAttribute('aria-label','Buka menu');button.textContent='☰';};
 button.addEventListener('click',()=>{const open=nav.classList.toggle('open');button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',open?'Tutup menu':'Buka menu');button.textContent=open?'×':'☰';});
 nav.addEventListener('click',e=>{if(e.target.closest('a'))close();});
 header.addEventListener('keydown',e=>{if(e.key==='Escape'){close();button.focus();}});
 document.addEventListener('click',e=>{if(!header.contains(e.target))close();});
 matchMedia('(min-width:981px)').addEventListener('change',()=>close());
})();
