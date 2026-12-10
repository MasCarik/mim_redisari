export const headers=['Materi','Soal','A','B','C','D','E','Kunci','Pembahasan','Bobot'];
export function questionsFromRows(rows){
 if(!Array.isArray(rows)||rows.length<2||rows.length>101)throw Error('Isi 1–100 soal pada satu lembar.');
 if(headers.some((h,i)=>String(rows[0][i]??'').trim()!==h))throw Error('Kolom harus sesuai template: '+headers.join(', '));
 return rows.slice(1).map((r,i)=>{
 const text=n=>String(r[n]??'').trim();const options=[2,3,4,5].map(text);if(text(6))options.push(text(6));
 const q={material:text(0),body:text(1),options,correct:text(7).toUpperCase(),explanation:text(8),weight:text(9)?Number(text(9)):1};
 if(!q.material||q.material.length>120||!q.body||q.body.length>4000||q.explanation.length>4000||options.some(x=>!x||x.length>2000)||! /^[A-E]$/.test(q.correct)||q.correct.charCodeAt(0)-65>=options.length||!Number.isInteger(q.weight)||q.weight<1||q.weight>100)throw Error('Soal baris '+(i+2)+' tidak valid. Periksa materi, opsi, kunci dan bobot.');
 return q;
 });
}
export function score(questions,answers){let earned=0,total=0;const materials=new Map();questions.forEach((q,i)=>{const m=materials.get(q.material)||{material:q.material,earned:0,total:0,correct:0,questions:0};total+=q.weight;m.total+=q.weight;m.questions++;if(answers[String(i)]===q.correct){earned+=q.weight;m.earned+=q.weight;m.correct++;}materials.set(q.material,m);});return {score:total?100*earned/total:0,materials:[...materials.values()].map(m=>({...m,percent:100*m.earned/m.total}))};}
export function secret(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');}
export function recommendation(percent,target=75){return percent>=target?'Pengayaan dan pemeriksaan penerapan pada konteks baru.':'Tinjau kesalahan, ajarkan ulang konsep dengan contoh konkret, lalu asesmen ulang.';}
export function csv(rows){return '\ufeff'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');}
