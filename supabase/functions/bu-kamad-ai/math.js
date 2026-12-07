// No eval, expression execution or dependency. Only these dimensional formulae are supported.
const schemas=Object.freeze({
 cuboidVolume:['p','l','h'],equilateralPrismVolume:['s','h'],cylinderLateral:['r','h','pi'],squarePyramidVolume:['s','h'],coneVolume:['r','h','pi'],sphereArea:['r','pi'],cuboidRatio:['v','h','ratio'],squarePrismArea:['s','h'],isoscelesPyramidVolume:['base','equal','h'],cylinderRadius:['v','h','pi']
});
export const mathSchema=JSON.stringify(schemas);
const fmt=n=>Number(n.toFixed(6)).toLocaleString('id-ID',{maximumFractionDigits:6,useGrouping:false});
export function calculate(spec){
 if(!spec||typeof spec!=='object'||Array.isArray(spec)||Object.keys(spec).some(k=>!['op','values'].includes(k)))throw Error('math-schema');
 const keys=schemas[spec.op],v=spec.values;
 if(!keys||!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||keys.some(k=>typeof v[k]!=='number'||!Number.isFinite(v[k])||v[k]<=0||v[k]>10000)||Object.keys(v).some(k=>!keys.includes(k)))throw Error('math-range');
 if(keys.includes('pi')&&![3.14,22/7,Math.PI].some(p=>Math.abs(p-v.pi)<1e-12))throw Error('math-pi');
 const {p,l,h,s,r,pi,base,equal,ratio}=v;let value,question,explanation,unit='cm³',extra={};
 switch(spec.op){
 case 'cuboidVolume':value=p*l*h;question=`Balok panjang ${fmt(p)} cm, lebar ${fmt(l)} cm, tinggi ${fmt(h)} cm. Berapa volumenya?`;explanation=`V = p × l × t = ${fmt(p)} × ${fmt(l)} × ${fmt(h)}`;break;
 case 'equilateralPrismVolume':value=s*s*Math.sqrt(3)/4*h;extra.exact=`${fmt(s*s*h/4)}√3`;question=`Prisma beralas segitiga sama sisi dengan sisi ${fmt(s)} cm dan tinggi prisma ${fmt(h)} cm. Berapa volumenya?`;explanation=`Luas alas = s²√3/4; V = (${fmt(s)}²√3/4) × ${fmt(h)} = ${extra.exact}. Nilai pendekatan, bukan luas alas s × s/2`;break;
 case 'cylinderLateral':value=2*pi*r*h;unit='cm²';question=`Tabung berjari-jari ${fmt(r)} cm, tinggi ${fmt(h)} cm, π = ${fmt(pi)}. Berapa luas selimutnya (tanpa tutup dan alas)?`;explanation=`L = 2πrt = 2 × ${fmt(pi)} × ${fmt(r)} × ${fmt(h)}`;break;
 case 'squarePyramidVolume':value=s*s*h/3;question=`Limas beralas persegi sisi ${fmt(s)} cm, tinggi tegak ${fmt(h)} cm. Berapa volumenya?`;explanation=`V = ⅓ × luas alas × t = ${fmt(s)}² × ${fmt(h)} ÷ 3`;break;
 case 'coneVolume':value=pi*r*r*h/3;question=`Kerucut berjari-jari ${fmt(r)} cm, tinggi tegak ${fmt(h)} cm, π = ${fmt(pi)}. Berapa volumenya?`;explanation=`V = ⅓πr²t = ${fmt(pi)} × ${fmt(r)}² × ${fmt(h)} ÷ 3 (bukan volume tabung)`;break;
 case 'sphereArea':value=4*pi*r*r;unit='cm²';question=`Bola berjari-jari ${fmt(r)} cm, π = ${fmt(pi)}. Berapa luas permukaannya?`;explanation=`L = 4πr² = 4 × ${fmt(pi)} × ${fmt(r)}²`;break;
 case 'cuboidRatio':extra.l=Math.sqrt(v.v/(h*ratio));extra.p=ratio*extra.l;value=extra.l;unit='cm';question=`Balok bervolume ${fmt(v.v)} cm³, tinggi ${fmt(h)} cm, panjang ${fmt(ratio)} kali lebarnya. Tentukan lebar dan panjang.`;explanation=`V = (${fmt(ratio)}l) × l × ${fmt(h)}; l = √(${fmt(v.v)} ÷ (${fmt(ratio)} × ${fmt(h)})); p = ${fmt(ratio)}l ≈ ${fmt(extra.p)} cm. Jangan membulatkan dimensi menjadi bilangan bulat tanpa diminta`;break;
 case 'squarePrismArea':value=2*s*s+4*s*h;unit='cm²';question=`Prisma beralas persegi sisi ${fmt(s)} cm dan tinggi ${fmt(h)} cm. Berapa luas permukaan termasuk kedua alas?`;explanation=`L = 2s² + 4st = 2 × ${fmt(s)}² + 4 × ${fmt(s)} × ${fmt(h)}`;break;
 case 'isoscelesPyramidVolume':if(base>=2*equal)throw Error('math-triangle');extra.altitude=Math.sqrt(equal*equal-base*base/4);extra.area=base*extra.altitude/2;value=extra.area*h/3;question=`Limas beralas segitiga sama kaki, alas segitiga ${fmt(base)} cm, kedua sisi sama ${fmt(equal)} cm. Tinggi tegak limas ${fmt(h)} cm. Berapa volumenya?`;explanation=`Tinggi segitiga = √(${fmt(equal)}² − (${fmt(base)}/2)²) = ${fmt(extra.altitude)} cm; luas alas = ${fmt(extra.area)} cm²; V = ⅓ × ${fmt(extra.area)} × ${fmt(h)}`;break;
 case 'cylinderRadius':value=Math.sqrt(v.v/(pi*h));unit='cm';question=`Tabung bervolume ${fmt(v.v)} cm³, tinggi ${fmt(h)} cm, π = ${fmt(pi)}. Berapa jari-jarinya?`;explanation=`V = πr²t; r = √(V/(πt)) = √(${fmt(v.v)}/(${fmt(pi)} × ${fmt(h)}))`;break;
 }
 if(!Number.isFinite(value)||value>1e15)throw Error('math-result');
 return {value,unit,...extra,question,explanation:explanation+` → ${fmt(value)} ${unit}.`,answer:`${fmt(value)} ${unit}`};
}
export function worksheetContext(messages){
 const text=messages.map(m=>m.content).join('\n'),latest=messages.at(-1).content;
 if(/ujian.{0,30}(?:sekarang|aktif)|sedang ujian/i.test(latest))return null;
 if(!/bangun ruang|balok|prisma|tabung|kerucut|limas|bola\b/i.test(text)||!/soal|hitung|volume|luas|pembahasan|kunci|koreksi|kenapa|lanjut|tulis ulang/i.test(latest))return null;
 const counts=[...text.matchAll(/\b(\d{1,2})\s*(?:soal|questions)/gi)];
 return {count:counts.length?Math.max(1,Number(counts.at(-1)[1])):null};
}
export function renderWorksheet(raw,expected){
 const parsed=JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g,''));
 if(!parsed||Object.keys(parsed).some(k=>!['items'].includes(k))||!Array.isArray(parsed.items)||!parsed.items.length||parsed.items.length>10)throw Error('worksheet-schema');
 const results=parsed.items.map(calculate);
 const complete=!expected||results.length===expected;
 return {reply:'Draf usulan — perlu telaah guru. Hitungan diperiksa kalkulator rumus terbatas; kesesuaian kurikulum belum diverifikasi. Soal akar/segitiga sama sisi memerlukan pengayaan kelas 6.\n\n'+results.map((r,i)=>`${i+1}. ${r.question}\nKunci: ${r.answer}\nPembahasan: ${r.explanation}`).join('\n\n'),complete,count:results.length,math:{scope:'10 rumus bangun ruang; hanya hitungan dan soal yang dirender ini',checked:results.length}};
}
export function worksheetInstruction(context){return `\nMODE SOAL TERSTRUKTUR: Susun atau ekstrak soal bangun ruang sesuai permintaan dan konteks. Jawaban asisten lama bisa salah; gunakan data asli pengguna, jangan mengganti dimensi agar bulat. Jika koreksi, rekonstruksi data soal dari riwayat, bukan jawaban salah. Untuk soal baru gunakan data sederhana sesuai kelas, orisinal dan bervariasi; hindari akar kecuali diminta. Kembalikan HANYA JSON {"items":[{"op":"cuboidVolume","values":{"p":8,"l":5,"h":3}}]} tanpa narasi. Server menyusun kalimat soal, kunci, pembahasan dan menghitung ulang, sehingga tidak perlu jawaban numerik model. Jumlah ${context.count||'sesuai soal pengguna (maksimal 10)'}. Operasi dan kunci angka wajib persis dalam schema: ${mathSchema}. Semua dimensi cm, volume cm³, luas cm²; pi hanya 3.14, 22/7 atau Math.PI numerik. Jangan konversi satuan atau operasi tak didukung diam-diam. Jika soal tidak dapat diwakili atau data kurang, JANGAN JSON; jawab teks dengan klarifikasi/batas dan jangan klaim hitungan terverifikasi. Tidak pernah menyebut kesalahan hitung sebagai sesuai kurikulum.`;}
