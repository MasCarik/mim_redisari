const KEYS={berita:"mim_admin_berita",kegiatan:"mim_admin_kegiatan",galeri:"mim_admin_galeri",guru:"mim_admin_guru",prestasi:"mim_admin_prestasi",ppdb:"mim_admin_ppdb"};
const initial={
 berita:[],kegiatan:[],galeri:[
  {id:1,title:"Gerbang MI Muhammadiyah Redisari",category:"Identitas Madrasah",date:"Dokumentasi"},
  {id:2,title:"Aktivitas siswa di halaman",category:"Kegiatan Siswa",date:"Dokumentasi"},
  {id:3,title:"Papan identitas madrasah",category:"Identitas Madrasah",date:"Dokumentasi"},
  {id:4,title:"Fasilitas madrasah",category:"Fasilitas",date:"Dokumentasi"}
 ],
 guru:[
  ["Erna Yuliana, S.Pd.","Kepala Madrasah"],["Makmuri","Bendahara"],["Dwi Isnaeni, S.Pd.I., M.Pd.","Guru Mapel"],["Siti Shoimah, A.Ma.","Guru Kelas"],["Yani Rohmawati, S.Pd.I.","Guru Kelas"],["Zain Arief Fikry, S.Pd.I.","Guru Kelas"],["Agustina Tri Wahyuni, S.Pd.","Guru Kelas"],["Wiwit Siti Rahayu, S.Pd.","Guru Kelas"],["Alfiyati Nur Syahidah, S.Pd.I.","Guru Kelas"],["Syifa Nafi’ah","OPM"],["Binti Yuliati","Penjaga dan Kebersihan"]
 ].map((x,i)=>({id:i+1,title:x[0],category:x[1]})),
 prestasi:[],ppdb:[]
};
let data={};
for(const key of Object.keys(KEYS)){try{const saved=localStorage.getItem(KEYS[key]);data[key]=saved?JSON.parse(saved):initial[key];}catch{data[key]=initial[key];}}
function save(key){localStorage.setItem(KEYS[key],JSON.stringify(data[key]));}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function toast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300);}
const titles={dashboard:"Dashboard",berita:"Berita & Artikel",kegiatan:"Agenda Kegiatan",galeri:"Galeri Foto",guru:"Guru & Tendik",prestasi:"Prestasi Siswa",ppdb:"Pendaftar PPDB",pengaturan:"Pengaturan Website"};
function go(page){document.querySelectorAll(".page").forEach(x=>x.classList.toggle("active",x.id==="page-"+page));document.querySelectorAll(".side-link").forEach(x=>x.classList.toggle("active",x.dataset.page===page));document.getElementById("pageTitle").textContent=titles[page];document.getElementById("crumb").textContent=titles[page];document.getElementById("sidebar").classList.remove("open");render();}
document.querySelectorAll(".side-link").forEach(b=>b.addEventListener("click",()=>go(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.goto)));
document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("today").textContent=new Intl.DateTimeFormat("id-ID",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date());
document.getElementById("year").textContent=new Date().getFullYear();
const fields={
 berita:[["title","Judul Berita","text"],["category","Kategori","select","Berita Umum|Pengumuman|Prestasi|Pendidikan"],["date","Tanggal","date"],["description","Ringkasan","textarea"],["status","Status","select","Draft|Terbit"]],
 kegiatan:[["title","Nama Kegiatan","text"],["category","Kategori","select","Keagamaan|Akademik|Olahraga|Pramuka|Lainnya"],["date","Tanggal","date"],["description","Keterangan","textarea"],["status","Status","select","Terjadwal|Selesai|Draft"]],
 galeri:[["title","Judul/Keterangan Foto","text"],["category","Kategori","select","Kegiatan Siswa|Fasilitas|Prestasi|Identitas Madrasah"],["date","Tanggal/Dokumentasi","text"],["description","Keterangan","textarea"]],
 guru:[["title","Nama Lengkap","text"],["category","Jabatan","select","Kepala Madrasah|Guru Kelas|Guru Mapel|Tenaga Kependidikan|Bendahara|Operator"]],
 prestasi:[["title","Nama Prestasi","text"],["category","Bidang/Kategori","text"],["date","Tanggal/Tahun","text"],["level","Tingkat","select","Madrasah|Kecamatan|Kabupaten|Provinsi|Nasional"],["description","Keterangan","textarea"]],
 ppdb:[["title","Nama Calon Siswa","text"],["parent","Nama Orang Tua/Wali","text"],["phone","Nomor HP","tel"],["date","Tanggal Pendaftaran","date"],["status","Status","select","Baru|Verifikasi|Diterima|Cadangan|Tidak Lolos"]]
};
let currentType="";
function openModal(type){currentType=type;document.getElementById("modalTitle").textContent=({berita:"Tulis Berita",kegiatan:"Tambah Kegiatan",galeri:"Tambah Dokumentasi",guru:"Tambah Personel",prestasi:"Tambah Prestasi",ppdb:"Input Pendaftar"})[type];const holder=document.getElementById("formFields");holder.innerHTML=fields[type].map(f=>{let input=f[2]==="textarea"?`<textarea name="${f[0]}" ${f[0]==="title"?"required":""}></textarea>`:f[2]==="select"?`<select name="${f[0]}">${f[3].split("|").map(o=>`<option>${o}</option>`).join("")}</select>`:`<input name="${f[0]}" type="${f[2]}" ${f[0]==="title"?"required":""}>`;return `<label>${f[1]}${input}</label>`;}).join("");document.getElementById("modalBackdrop").classList.add("show");}
function closeModal(){document.getElementById("modalBackdrop").classList.remove("show");document.getElementById("dataForm").reset();}
document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>openModal(b.dataset.add)));
document.getElementById("closeModal").onclick=closeModal;document.getElementById("cancelModal").onclick=closeModal;
document.getElementById("modalBackdrop").addEventListener("click",e=>{if(e.target.id==="modalBackdrop")closeModal();});
document.getElementById("dataForm").addEventListener("submit",e=>{e.preventDefault();const obj=Object.fromEntries(new FormData(e.target).entries());obj.id=Date.now();data[currentType].unshift(obj);save(currentType);closeModal();render();toast("Data berhasil disimpan di browser ini.");});
function removeItem(type,id){if(!confirm("Hapus data ini?"))return;data[type]=data[type].filter(x=>x.id!==Number(id));save(type);render();toast("Data dihapus.");}
function row(item,type){const title=esc(item.title),cat=esc(item.category||"-"),date=esc(item.date||"-"),status=esc(item.status||"Tersimpan");let cells="";
if(type==="guru")cells=`<td>${title}</td><td>${cat}</td>`;
else if(type==="ppdb")cells=`<td>${title}</td><td>${esc(item.parent||"-")}</td><td>${esc(item.phone||"-")}</td><td><span class="status">${status}</span></td>`;
else if(type==="prestasi")cells=`<td>${title}</td><td>${cat}</td><td>${esc(item.level||"-")}</td><td>${date}</td>`;
else cells=`<td>${title}</td><td>${cat}</td><td>${date}</td><td><span class="status">${status}</span></td>`;
return `<tr>${cells}<td><button class="action-btn" data-delete="${type}" data-id="${item.id}">Hapus</button></td></tr>`;}
function fillTable(type){const el=document.getElementById("table-"+type);if(!el)return;el.innerHTML=data[type].length?data[type].map(x=>row(x,type)).join(""):`<tr><td colspan="6"><div class="empty">Belum ada data. Klik tombol tambah untuk memulai.</div></td></tr>`;}
function render(){
 for(const t of ["berita","kegiatan","guru","prestasi","ppdb"])fillTable(t);
 document.getElementById("count-berita").textContent=data.berita.length;document.getElementById("count-ppdb").textContent=data.ppdb.length;
 document.getElementById("stat-berita").textContent=data.berita.length;document.getElementById("stat-kegiatan").textContent=data.kegiatan.length;document.getElementById("stat-guru").textContent=data.guru.length;document.getElementById("stat-ppdb").textContent=data.ppdb.length;
 const recent=[...data.berita,...data.kegiatan].sort((a,b)=>(b.id||0)-(a.id||0)).slice(0,5);
 document.getElementById("recentContent").innerHTML=recent.length?recent.map(x=>`<div class="recent-item"><div><b>${esc(x.title)}</b><small>${esc(x.category||"Konten")} · ${esc(x.date||"")}</small></div><span class="status">${esc(x.status||"Tersimpan")}</span></div>`).join(""):`<div class="empty">Belum ada berita atau kegiatan. Mulai tambahkan konten pertama.</div>`;
 document.getElementById("galleryAdmin").innerHTML=data.galeri.map(x=>`<div class="gallery-tile"><img src="assets/identitas-madrasah.jpg" alt=""><div><b>${esc(x.title)}</b><button class="action-btn" data-delete="galeri" data-id="${x.id}">Hapus</button><br><small>${esc(x.category||"Dokumentasi")}</small></div></div>`).join("")||`<div class="empty">Belum ada dokumentasi.</div>`;
 document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>removeItem(b.dataset.delete,b.dataset.id));
}
function backup(){const blob=new Blob([JSON.stringify({app:"MI Muhammadiyah Redisari Admin",version:"0.6",exportedAt:new Date().toISOString(),data},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="backup-data-mim-redisari.json";a.click();URL.revokeObjectURL(a.href);toast("Backup data diunduh.");}
document.getElementById("backupBtn").onclick=backup;document.getElementById("backupBtn2").onclick=backup;
document.getElementById("restoreFile").addEventListener("change",async e=>{const f=e.target.files[0];if(!f)return;try{const parsed=JSON.parse(await f.text());if(!parsed.data)throw Error();for(const k of Object.keys(KEYS)){if(Array.isArray(parsed.data[k])){data[k]=parsed.data[k];save(k);}}render();toast("Backup berhasil dipulihkan.");}catch{toast("File backup tidak valid.");}e.target.value="";});
render();
