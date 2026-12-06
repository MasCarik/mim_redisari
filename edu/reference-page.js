import {references,limitations} from './references.js';
import {textNode} from './core.js';
document.getElementById('limits').textContent=limitations;
for(const r of references) {
 const box=document.createElement('details'); box.className='card'; box.append(textNode(document,'summary',r.number+' · '+r.status));
 for(const [label,value] of [['Penerbit',r.publisher],['Kategori',r.category],['Diperiksa',r.checked],['Bukti dibaca',r.evidence],['Cakupan dan batas',r.scope],['Mengubah',r.amends],['Diubah oleh',r.amendedBy],['Mencabut',r.replaces],['Diganti oleh',r.replacedBy]]) if(value) box.append(textNode(document,'p',label+': '+value));
 const link=textNode(document,'a','Buka sumber resmi'); link.href=r.url; link.rel='noopener noreferrer'; box.append(link); document.getElementById('references').append(box);
}
