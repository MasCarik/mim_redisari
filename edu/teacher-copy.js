// Only ephemeral copy context. Never part of the editorial payload or transport.
export const grades = Object.freeze(['1','2','3','4','5','6']);
export const phaseFor = grade => ({1:'A',2:'A',3:'B',4:'B',5:'C',6:'C'})[grade] || '';
export function groupByGrade(items) {
  return Object.fromEntries(grades.map(grade=>[grade,items.filter(row=>row.payload.grade===grade)]));
}
export const identityFields = Object.freeze({teacher:['Nama guru pengguna / pengampu',100],number:['NIP / NUPTK (opsional)',40],school:['Nama madrasah',140],year:['Tahun ajaran (opsional)',30],semester:['Semester (opsional)',30],date:['Tanggal (opsional)',40],group:['Rombel (opsional)',40]});
export function emptyIdentity() { return {teacher:'',number:'',school:'MI Muhammadiyah Redisari',year:'',semester:'',date:'',group:''}; }
export function validateIdentity(input) {
  const data={},errors=[];
  for(const [key,[label,max]] of Object.entries(identityFields)) {
    const v=input?.[key];
    if(typeof v!=='string'||v.length>max||/[\u0000-\u001f\u007f]/.test(v||'')) errors.push(label+': teks tidak valid atau terlalu panjang.');
    else data[key]=v.trim();
  }
  return {data,errors,valid:!errors.length};
}
export function identityLines(identity,grade) {
  const checked=validateIdentity(identity);
  if(!checked.valid) throw Error(checked.errors.join(' '));
  const p=checked.data;
  return [ ['Guru pengguna / pengampu',p.teacher||'[Nama guru belum diisi]'],['Madrasah',p.school||'[Nama madrasah belum diisi]'],['Kelas / fase',grade+' / '+phaseFor(grade)],...Object.entries(identityFields).filter(([k])=>!['teacher','school'].includes(k)&&p[k]).map(([k,[label]])=>[label.replace(' (opsional)',''),p[k]]) ];
}
export function renderIdentity(doc,identity,grade) {
  const block=doc.createElement('div'); block.className='copy-identity';
  for(const [label,value] of identityLines(identity,grade)) { const p=doc.createElement('p');p.textContent=label+': '+value;block.append(p); }
  return block;
}
