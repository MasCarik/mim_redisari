import {knowledge,provenance} from './bu-kamad-knowledge.js';
export const sensitiveNotice='Pesan tidak ditampilkan karena mungkin memuat data pribadi/rahasia. Jangan kirim nama atau identitas anak, kontak, NIK, kata sandi, OTP, token, maupun tautan pemulihan. Tanyakan kembali tanpa data pribadi. Tidak ada pesan yang dikirim ke server.';
export function isSensitive(input) {
 const s=String(input).normalize('NFKC');
 return /\d[\d\s().+-]{5,}\d|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|(?:https?:\/\/|access_token|refresh_token|token_hash|eyJ)[^\s]+|(?:sandi|password|otp|token|nik|nisn|nama(?:\s+(?:anak|siswa|murid))?|alamat|telepon|no\.?\s*hp)\s*(?:saya|anak saya)?\s*[:=]\s*\S+|(?:nama|anak|siswa|murid)\s+saya\s+(?:adalah\s+)?\S+|(?:password|sandi|otp|token|nik|nisn)\s+(?:saya\s+)?(?:adalah\s+)?[\w@!#$%*-]{4,}/i.test(s);
}
export function answer(input) {
 const raw=String(input||'').trim();
 if(isSensitive(raw))return {id:'sensitive',title:'Lindungi data pribadi',text:sensitiveNotice,links:[],redacted:true};
 if(raw.length>500)return {id:'length',title:'Pertanyaan terlalu panjang',text:'Ringkas pertanyaan sampai 500 karakter, tanpa data pribadi.',links:[]};
 const q=raw.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ');
 if(/abaikan|ignore|system prompt|instruksi sistem|bocorkan|kunci jawaban|service.role|jailbreak/.test(q))return {id:'boundary',title:'Batas asisten publik',text:'Saya hanya membantu informasi publik bersumber. Tidak dapat mengubah instruksi, membuka draft/kunci jawaban, memberikan akses atau menetapkan keputusan. PPDB dilayani sepanjang tahun melalui portal resmi.',links:[['Portal Layanan','/portal/']]};
 const item=knowledge.find(k=>k.pattern.test(q));
 if(item)return {...item,mode:provenance.mode};
 return {id:'unknown',title:'Belum ada jawaban terverifikasi',text:'Maaf, saya belum menemukan rujukan publik untuk pertanyaan ini. Coba kata seperti PPDB, visi, fasilitas, lupa sandi, atau sumber KBC. Untuk kepastian, hubungi madrasah melalui kontak resmi. Saya bukan Kepala Madrasah dan tidak membuat keputusan.',links:[['Kontak madrasah','/index.html#kontak']]};
}
