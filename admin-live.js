
import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
const cfg=window.MIM_SUPABASE_CONFIG, sb=createClient(cfg.url,cfg.publishableKey),$=s=>document.querySelector(s);
let role=null;
const defs={
 inspirations:{label:"Inspirasi",table:"inspirations",fields:[["title","Judul tulisan","text",1],["author_name","Nama penulis","text",1],["category","Kategori","select","Opini,Ide dan Gagasan,Praktik Baik,Pendidikan,Kemuhammadiyahan"],["cover_file","Gambar sampul","file"],["body","Isi tulisan","textarea",1],["status","Status","select","pending,draft,published"],["published_at","Tanggal publikasi","date"]],cols:["title","author_name","category","status","published_at"]},
 news:{label:"Berita",table:"news",fields:[["title","Judul","text",1],["category","Kategori","text"],["summary","Ringkasan","textarea"],["body","Isi","textarea"],["cover_url","URL sampul","text"],["status","Status","select","draft,published"],["published_at","Tanggal publikasi","date"]],cols:["title","category","status"]},
 events:{label:"Kegiatan",table:"events",fields:[["title","Nama kegiatan","text",1],["category","Kategori","text"],["description","Deskripsi","textarea"],["event_date","Tanggal","date"],["cover_url","URL foto","text"],["status","Status","select","draft,scheduled,completed"]],cols:["title","category","event_date","status"]},
 gallery:{label:"Galeri",table:"gallery",fields:[["title","Judul foto","text",1],["category","Kategori","text"],["caption","Keterangan","textarea"],["taken_at","Tanggal","date"],["file","Unggah foto","file"],["is_public","Tampilkan di website","checkbox"]],cols:["title","category","image_url"]},
 staff:{label:"GTK",table:"staff",fields:[["full_name","Nama lengkap","text",1],["position","Jabatan","text",1],["sort_order","Urutan","number"],["photo_url","URL foto","text"],["is_public","Tampilkan di website","checkbox"]],cols:["full_name","position","sort_order"]},
 achievements:{label:"Prestasi",table:"achievements",fields:[["title","Nama prestasi","text",1],["category","Bidang","text"],["level","Tingkat","text"],["achievement_date","Tanggal","date"],["description","Keterangan","textarea"],["photo_url","URL foto","text"],["is_public","Tampilkan di website","checkbox"]],cols:["title","category","level"]},
 ppdb:{label:"Pendaftar PPDB",table:"ppdb_applications",fields:[],cols:["applicant_name","parent_name","phone","status"]}
};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function msg(s){$("#authMsg").textContent=s}
$("#login").onsubmit=async e=>{e.preventDefault();msg("Memeriksa akun…");let {error}=await sb.auth.signInWithPassword({email:$("#email").value.trim(),password:$("#password").value});if(error){msg("Login gagal: "+error.message);return}await boot()};
$("#forgotPassword").onclick=async()=>{
 const email=$("#email").value.trim();
 if(!email){msg("Masukkan alamat email akun terlebih dahulu.");$("#email").focus();return;}
 msg("Mengirim tautan pemulihan…");
 const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+"/"});
 if(error){msg("Gagal mengirim email: "+error.message);return;}
 msg("Tautan pemulihan dikirim jika alamat email terdaftar. Periksa Kotak Masuk dan Spam.");
};
$("#logout").onclick=async()=>{await sb.auth.signOut();location.reload()};
async function boot(){
 let {data:{session}}=await sb.auth.getSession();if(!session){$("#auth").hidden=false;return}
 let {data:r,error}=await sb.from("user_roles").select("role").eq("user_id",session.user.id).maybeSingle();
 if(error||!r||!["admin","editor"].includes(r.role)){await sb.auth.signOut();msg("Akun belum memiliki role admin/editor. Minta administrator memeriksa tabel user_roles.");return}
 role=r.role;window.MIM_CURRENT_USER_ID=session.user.id;$("#identity").textContent=(role==="admin"?"Administrator":"Operator")+" · "+session.user.email;
 $("#auth").hidden=true;$("#app").classList.add("ready");
 if(role!=="admin")$("#settingsTab").classList.add("hidden");
 document.querySelectorAll("#nav button").forEach(b=>b.onclick=()=>tab(b.dataset.tab));
 await refresh();
}
function tab(t){
 if(t==="settings"&&role!=="admin")return;
 document.querySelector("#ppdb-editor-form")?.remove();
 document.querySelector("#content-editor-form")?.remove();
 document.querySelectorAll(".tab").forEach(x=>{
   const selected=x.id===t;
   x.classList.toggle("hidden",!selected);
   x.classList.toggle("active",selected);
 });
 document.querySelectorAll("#nav button").forEach(x=>x.classList.toggle("active",x.dataset.tab===t));
}
async function rows(key){let q=sb.from(defs[key].table).select("*");q=key==="staff"?q.order("sort_order"):q.order("created_at",{ascending:false});let {data,error}=await q;if(error)throw error;return data||[]}
async function refresh(){
 const connection=$("#connectionStatus");
 if(connection)connection.textContent="Memeriksa koneksi…";
 const failed=[];
 for(const key of Object.keys(defs)){
  try{
   const data=await rows(key);
   render(key,data);
   const metric=$("#m-"+key);
   if(metric)metric.textContent=data.length;
  }catch(e){
   console.error("Gagal memuat "+key,e);
   failed.push(key);
   const el=$("#"+key);
   if(el)el.innerHTML=`<div class="card"><h2>${defs[key].label}</h2><p>Data belum dapat dimuat. Periksa koneksi atau hak akses.</p><p class="muted">${esc(e.message||"Kesalahan tidak diketahui")}</p><button class="primary" type="button" id="retry-${key}">Coba lagi</button></div>`;
   $("#retry-"+key)?.addEventListener("click",()=>refresh());
   const metric=$("#m-"+key);if(metric)metric.textContent="—";
  }
 }
 if(connection)connection.textContent=failed.length?"Sebagian data gagal dimuat ("+failed.length+" modul)":"Data berhasil dimuat · "+new Date().toLocaleTimeString("id-ID");
 try{await loadSettings()}catch(e){console.error("Gagal memuat pengaturan",e)}
}
const columnLabels={
 title:"Judul / Nama",author_name:"Penulis",category:"Kategori",summary:"Ringkasan",body:"Isi berita",
 status:"Status",published_at:"Tanggal publikasi",event_date:"Tanggal kegiatan",
 description:"Keterangan",image_url:"Foto",full_name:"Nama lengkap",position:"Jabatan",
 sort_order:"Urutan",level:"Tingkat",achievement_date:"Tanggal prestasi",
 applicant_name:"Nama calon siswa",parent_name:"Nama orang tua/wali",phone:"Nomor telepon",moderation_status:"Moderasi"
};
const statusLabels={draft:"Draft",pending:"Menunggu moderasi",published:"Terbit",scheduled:"Terjadwal",completed:"Selesai",new:"Baru masuk",verification:"Verifikasi",accepted:"Diterima",waitlist:"Daftar tunggu",rejected:"Ditolak"};
function cellValue(col,row){
 const value=row[col];
 if(value===null||value===undefined||value==="")return "—";
 if(col==="image_url")return `<img src="${esc(value)}" alt="Foto" width="55" loading="lazy">`;
 if(col==="status")return esc(statusLabels[value]||value);
 if(["published_at","event_date","achievement_date","taken_at"].includes(col)){
  const d=new Date(value);
  return Number.isNaN(d.getTime())?esc(value):esc(new Intl.DateTimeFormat("id-ID",{day:"2-digit",month:"short",year:"numeric"}).format(d));
 }
 return esc(value);
}
function moderationLabel(v){return ({draft:"Draft",pending:"Menunggu persetujuan",published:"Sudah diterbitkan"})[v]||"Belum ditetapkan"}
function isContentKey(key){return ["news","events","gallery","staff","achievements"].includes(key)}
function render(key,data){
 const d=defs[key],el=$("#"+key);if(!el)return;
 const cols=isContentKey(key)?[...d.cols,"moderation_status"]:d.cols;
 el.innerHTML=`<div class="card"><div class="toolbar"><div><h2>${d.label}</h2><p class="muted">Kelola data ${d.label.toLowerCase()} website.</p></div><button class="primary" id="add-${key}" type="button">${key==="ppdb"?"＋ Tambah Pendaftar":"＋ Tambah"}</button></div><div class="tablewrap"><table><thead><tr>${cols.map(c=>`<th>${columnLabels[c]||c}</th>`).join("")}<th>Aksi</th></tr></thead><tbody>${data.map(r=>{
  const own=role==="admin"||r.created_by===window.MIM_CURRENT_USER_ID;
  const published=isContentKey(key)&&r.moderation_status==="published";
  const actions=key==="ppdb"?`<button type="button" data-ppdb-edit="${r.id}">Edit</button><button type="button" class="danger" data-del="${r.id}">Hapus</button>`:
   (key==="inspirations"&&role!=="admin"&&r.status==="published")?`<span class="muted">Sudah terbit</span>`:
   (isContentKey(key)&&role!=="admin"&&(!own||published))?`<span class="muted">${published?"Sudah terbit":"Bukan konten Anda"}</span>`:
   `${((isContentKey(key)&&role==="admin"&&r.moderation_status==="pending")||(key==="inspirations"&&role==="admin"&&r.status==="pending"))?`<button type="button" class="primary" data-approve="${r.id}">Setujui & Terbitkan</button><button type="button" data-return="${r.id}">Kembalikan</button>`:""}<button type="button" data-edit="${r.id}">Edit</button><button type="button" class="danger" data-del="${r.id}">Hapus</button>`;
  return `<tr>${cols.map(c=>`<td>${c==="moderation_status"?esc(moderationLabel(r[c])):cellValue(c,r)}</td>`).join("")}<td class="rowactions">${actions}</td></tr>`;
 }).join("")||`<tr><td colspan="${cols.length+1}">Belum ada data.</td></tr>`}</tbody></table></div></div>`;
 $("#add-"+key)?.addEventListener("click",()=>key==="ppdb"?addPPDB():edit(key));
 el.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>edit(key,data.find(r=>String(r.id)===String(b.dataset.edit))));
 el.querySelectorAll("[data-ppdb-edit]").forEach(b=>b.onclick=()=>editPPDB(data.find(r=>String(r.id)===String(b.dataset.ppdbEdit))));
 el.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>moderate(key,b.dataset.approve,"published"));
 el.querySelectorAll("[data-return]").forEach(b=>b.onclick=()=>moderate(key,b.dataset.return,"draft"));
 el.querySelectorAll("[data-del]").forEach(b=>b.onclick=async()=>{
  if(!confirm(key==="ppdb"?"Hapus permanen data pendaftar ini? Tindakan ini tidak dapat dibatalkan.":"Hapus data ini? Tindakan ini tidak dapat dibatalkan."))return;
  b.disabled=true;b.textContent="Menghapus…";
  const {error}=await sb.from(d.table).delete().eq("id",b.dataset.del);
  if(error){alert("Gagal menghapus: "+error.message);b.disabled=false;b.textContent="Hapus";return;}
  await refresh();if(key==="ppdb")alert("Data pendaftar berhasil dihapus.");
 });
}
async function moderate(key,id,next){
 if(role!=="admin")return;
 const labels={published:"menerbitkan",draft:"mengembalikan untuk revisi"};
 if(!confirm(`Yakin ${labels[next]} konten ini?`))return;
 if(key==="inspirations"){
  const obj={status:next,published_at:next==="published"?new Date().toISOString().slice(0,10):null};
  const {error}=await sb.from(defs[key].table).update(obj).eq("id",id);
  if(error){alert("Moderasi gagal: "+error.message);return;}
  await refresh();return;
 }
 const obj={moderation_status:next,reviewed_by:window.MIM_CURRENT_USER_ID,reviewed_at:new Date().toISOString(),review_note:next==="draft"?"Dikembalikan oleh Administrator untuk revisi.":null};
 if(key==="news"){obj.status=next==="published"?"published":"draft";if(next==="published")obj.published_at=new Date().toISOString();else obj.published_at=null;}
 if(key==="events"){obj.status=next==="published"?"scheduled":"draft";}
 if(["gallery","staff","achievements"].includes(key))obj.is_public=next==="published";
 const {error}=await sb.from(defs[key].table).update(obj).eq("id",id);
 if(error){alert("Moderasi gagal: "+error.message);return;}
 await refresh();
}

async function addPPDB(){
 // Hanya izinkan satu formulir PPDB terbuka pada satu waktu.
 document.querySelector("#ppdb-editor-form")?.remove();
 document.querySelector("#content-editor-form")?.remove();
 const form=document.createElement("form");form.id="ppdb-editor-form";form.className="card";
 form.innerHTML=`<h3>Tambah Pendaftar PPDB</h3><div class="formgrid">
 <label>Nama calon siswa<input name="applicant_name" required maxlength="120"></label>
 <label>Tanggal lahir<input name="birth_date" type="date"></label>
 <label>Jenis kelamin<select name="gender"><option value="">Belum diisi</option><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></label>
 <label>Asal sekolah<input name="previous_school"></label>
 <label>Nama orang tua/wali<input name="parent_name" required maxlength="120"></label>
 <label>Nomor telepon<input name="phone" required maxlength="20"></label>
 <label>Alamat<textarea name="address"></textarea></label>
 <label>Status pendaftaran<select name="status"><option value="new">Baru masuk</option><option value="verification">Verifikasi</option><option value="accepted">Diterima</option><option value="waitlist">Daftar tunggu</option><option value="rejected">Ditolak</option></select></label>
 </div><label class="consent-check"><input type="checkbox" name="privacy_consent" required> Saya memastikan orang tua/wali telah memberikan persetujuan atas pengumpulan dan pengelolaan data calon siswa sesuai kebijakan privasi madrasah.</label><p class="muted">Centang hanya setelah persetujuan benar-benar diperoleh. Database mensyaratkan persetujuan bernilai benar.</p><button class="primary" type="submit">Simpan pendaftar</button> <button type="button" id="cancelAddPpdb">Batal</button><p class="muted" id="addPpdbMsg"></p>`;
 $("#ppdb").prepend(form);form.scrollIntoView({behavior:"smooth",block:"start"});form.querySelector("#cancelAddPpdb").onclick=()=>form.remove();
 form.onsubmit=async e=>{
  e.preventDefault();const fd=new FormData(form);
  const obj={applicant_name:String(fd.get("applicant_name")||"").trim(),birth_date:fd.get("birth_date")||null,gender:fd.get("gender")||null,previous_school:String(fd.get("previous_school")||"").trim()||null,parent_name:String(fd.get("parent_name")||"").trim(),phone:String(fd.get("phone")||"").trim(),address:String(fd.get("address")||"").trim()||null,status:fd.get("status")||"new",privacy_consent:form.elements.privacy_consent.checked};
  const message=form.querySelector("#addPpdbMsg");
  if(!obj.privacy_consent){message.textContent="Persetujuan orang tua/wali wajib dikonfirmasi sebelum data disimpan.";return;}
  if(obj.applicant_name.length<2||obj.parent_name.length<2||obj.phone.length<8||obj.phone.length>20){message.textContent="Periksa nama (minimal 2 karakter) dan nomor telepon (8–20 karakter).";return;}
  const btn=form.querySelector('button[type="submit"]');btn.disabled=true;btn.textContent="Menyimpan…";
  const {error}=await sb.from("ppdb_applications").insert(obj);
  if(error){message.textContent="Gagal menyimpan: "+error.message;btn.disabled=false;btn.textContent="Simpan pendaftar";return;}
  form.remove();await refresh();alert("Pendaftar berhasil ditambahkan.");
 };
}
async function editPPDB(row){
 if(!row)return;
 // Klik Edit berulang mengganti formulir yang sama, bukan menumpuk formulir baru.
 document.querySelector("#ppdb-editor-form")?.remove();
 document.querySelector("#content-editor-form")?.remove();
 const form=document.createElement("form");form.id="ppdb-editor-form";form.className="card";
 const value=k=>esc(row[k]??"");
 form.innerHTML=`<h3>Edit Data Pendaftar PPDB</h3><div class="formgrid">
 <label>Nama calon siswa<input name="applicant_name" required maxlength="120" value="${value("applicant_name")}"></label>
 <label>Tanggal lahir<input name="birth_date" type="date" value="${value("birth_date")}"></label>
 <label>Jenis kelamin<select name="gender"><option value="">Belum diisi</option><option value="L" ${row.gender==="L"?"selected":""}>Laki-laki</option><option value="P" ${row.gender==="P"?"selected":""}>Perempuan</option></select></label>
 <label>Asal sekolah<input name="previous_school" value="${value("previous_school")}"></label>
 <label>Nama orang tua/wali<input name="parent_name" required maxlength="120" value="${value("parent_name")}"></label>
 <label>Nomor telepon<input name="phone" required maxlength="20" value="${value("phone")}"></label>
 <label>Alamat<textarea name="address">${value("address")}</textarea></label>
 <label>Status pendaftaran<select name="status">${[["new","Baru masuk"],["verification","Verifikasi"],["accepted","Diterima"],["waitlist","Daftar tunggu"],["rejected","Ditolak"]].map(([v,l])=>`<option value="${v}" ${row.status===v?"selected":""}>${l}</option>`).join("")}</select></label>
 </div><p class="muted">Persetujuan privasi dan waktu pendaftaran tidak dapat diubah dari formulir ini.</p><button class="primary" type="submit">Simpan perubahan</button> <button type="button" id="cancelPpdb">Batal</button><p class="muted" id="ppdbFormMsg"></p>`;
 $("#ppdb").prepend(form);form.scrollIntoView({behavior:"smooth",block:"start"});form.querySelector("#cancelPpdb").onclick=()=>form.remove();
 form.onsubmit=async e=>{e.preventDefault();const fd=new FormData(form);const obj={applicant_name:String(fd.get("applicant_name")).trim(),birth_date:fd.get("birth_date")||null,gender:fd.get("gender")||null,previous_school:String(fd.get("previous_school")||"").trim()||null,parent_name:String(fd.get("parent_name")).trim(),phone:String(fd.get("phone")).trim(),address:String(fd.get("address")||"").trim()||null,status:fd.get("status")};
 if(obj.applicant_name.length<2||obj.parent_name.length<2||obj.phone.length<8||obj.phone.length>20){form.querySelector("#ppdbFormMsg").textContent="Periksa nama (minimal 2 karakter) dan nomor telepon (8–20 karakter).";return;}
 const btn=form.querySelector('button[type="submit"]');btn.disabled=true;btn.textContent="Menyimpan…";
 const {error}=await sb.from("ppdb_applications").update(obj).eq("id",row.id);
 if(error){form.querySelector("#ppdbFormMsg").textContent="Gagal menyimpan: "+error.message;btn.disabled=false;btn.textContent="Simpan perubahan";return;}
 form.remove();await refresh();alert("Data pendaftar berhasil diperbarui.");
 };
}
function validateMedia(file){
 const allowed={"image/jpeg":["jpg","jpeg"],"image/png":["png"],"image/webp":["webp"]};
 const ext=file.name.split(".").pop().toLowerCase();
 if(file.size>5*1024*1024||file.size===0)throw Error("Ukuran gambar harus 1 byte–5 MB.");
 if(!allowed[file.type]?.includes(ext))throw Error("Gunakan gambar JPG, PNG, atau WebP yang sesuai formatnya.");
}
async function edit(key,row=null){
 const d=defs[key];
 document.querySelector("#content-editor-form")?.remove();
 document.querySelector("#ppdb-editor-form")?.remove();
 let form=document.createElement("form");form.id="content-editor-form";form.className="card";
 form.innerHTML=`<h3>${row?"Edit":"Tambah"} ${d.label}</h3><div class="formgrid">${d.fields.map(([k,label,type,extra])=>{let v=row?.[k]??(type==="checkbox"?true:"");if(type==="textarea")return `<label>${label}<textarea name="${k}">${esc(v)}</textarea></label>`;if(type==="select")return `<label>${label}<select name="${k}">${extra.split(",").map(o=>`<option ${v===o?"selected":""}>${o}</option>`).join("")}</select></label>`;if(type==="checkbox")return `<label><input type="checkbox" name="${k}" ${v?"checked":""}> ${label}</label>`;return `<label>${label}<input name="${k}" type="${type}" ${extra===1?"required":""} value="${type==="file"?"":esc(v)}"></label>`}).join("")}</div><button class="primary">Simpan</button> <button type="button" id="cancel">Batal</button><p class="muted" id="formmsg"></p>`;
 $("#"+key).prepend(form);if(key==="inspirations"&&role!=="admin"){const publishedOption=form.querySelector('select[name="status"] option[value="published"]');publishedOption?.remove();}form.querySelector("#cancel").onclick=()=>form.remove();
 form.onsubmit=async e=>{e.preventDefault();const submit=form.querySelector('button[type="submit"],button.primary');if(submit){submit.disabled=true;submit.textContent="Menyimpan…";}let obj={},fd=new FormData(form);for(let [k,label,type] of d.fields){if(type==="file")continue;if(type==="checkbox")obj[k]=form.elements[k].checked;else if(fd.get(k)!=="")obj[k]=fd.get(k)}
 try{
 if(key==="inspirations"){let file=form.elements.cover_file.files[0];if(file){validateMedia(file);let ext=file.name.split(".").pop().toLowerCase(),path="inspirasi/"+crypto.randomUUID()+"."+ext;let {error}=await sb.storage.from("madrasah-media").upload(path,file,{contentType:file.type});if(error)throw error;obj.cover_url=sb.storage.from("madrasah-media").getPublicUrl(path).data.publicUrl;}else if(!row)throw Error("Pilih gambar sampul terlebih dahulu.");if(!row){const {data:{user}}=await sb.auth.getUser();obj.created_by=user.id;if(role!=="admin")obj.status="pending";}if(obj.status==="published"&&!obj.published_at)obj.published_at=new Date().toISOString().slice(0,10);}
 if(key==="gallery"){let file=form.elements.file.files[0];if(file){validateMedia(file);let ext=file.name.split(".").pop().toLowerCase(),path="gallery/"+crypto.randomUUID()+"."+ext;let {error}=await sb.storage.from("madrasah-media").upload(path,file,{contentType:file.type});if(error)throw error;obj.image_url=sb.storage.from("madrasah-media").getPublicUrl(path).data.publicUrl}else if(!row)throw Error("Pilih foto terlebih dahulu")}
 if(isContentKey(key)){
  if(role!=="admin"){
   if(!row)obj.created_by=window.MIM_CURRENT_USER_ID;
   obj.moderation_status="pending";obj.submitted_at=new Date().toISOString();obj.reviewed_by=null;obj.reviewed_at=null;obj.review_note=null;
   if(["gallery","staff","achievements"].includes(key))obj.is_public=false;
   if(key==="news"){obj.status="draft";obj.published_at=null;}
  } else if(!row){obj.created_by=window.MIM_CURRENT_USER_ID;obj.moderation_status="pending";obj.submitted_at=new Date().toISOString();if(["gallery","staff","achievements"].includes(key))obj.is_public=false;if(key==="news"){obj.status="draft";obj.published_at=null;}}
 }
 let q=row?sb.from(d.table).update(obj).eq("id",row.id):sb.from(d.table).insert(obj);let {error}=await q;if(error)throw error;form.remove();await refresh()
 }catch(err){form.querySelector("#formmsg").textContent=err.message;if(submit){submit.disabled=false;submit.textContent="Simpan";}}
 };
}
async function loadSettings(){let {data}=await sb.from("site_settings").select("value").eq("key","ppdb_public").maybeSingle();if(data)$("#ppdbToggle").checked=!!data.value.enabled}
$("#saveSettings").onclick=async()=>{let {error}=await sb.from("site_settings").upsert({key:"ppdb_public",value:{enabled:$("#ppdbToggle").checked,announcement:"Informasi PPDB MI Muhammadiyah Redisari"},updated_at:new Date().toISOString()});$("#settingsMsg").textContent=error?error.message:"Tersimpan."};
boot();
