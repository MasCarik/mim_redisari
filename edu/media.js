// Schema v1 mirrors the private migration. No content, identity or answers are persisted.
export const visuals=Object.freeze(['pencil','book','seed','plant','person','water','box','grid','meeting','emotion']);
export const activityKinds=Object.freeze(['match','count','choice','deliberate']);
export function validateMedia(m) {
  if(m===null||m===undefined)return {valid:false,missing:true};
  const object=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
  const text=(v,max=2000)=>typeof v==='string'&&[...v].length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);
  const id=v=>text(v,64)&&/^[a-z][a-z0-9-]{0,63}$/.test(v);
  const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100;
  const list=(v,min,max)=>Array.isArray(v)&&v.length>=min&&v.length<=max;
  try {
    if(!object(m,['schema_version','guide','cards','activities','worksheet'])||m.schema_version!==1||!text(m.guide,6000)||!list(m.cards,3,24)||!list(m.activities,3,12)||!list(m.worksheet,3,12))return {valid:false,missing:false};
    const ids=new Set(),activities=new Set();
    for(const c of m.cards){
      if(!object(c,['id','label','text','visual','x','y','value'])||!id(c.id)||ids.has(c.id)||!['label','text','visual'].every(k=>text(c[k]))||!visuals.includes(c.visual)||!['x','y','value'].every(k=>num(c[k])))return {valid:false,missing:false};
      ids.add(c.id);
    }
    for(const a of m.activities){
      if(!object(a,['id','kind','prompt','card_ids','options','target'])||!id(a.id)||activities.has(a.id)||!activityKinds.includes(a.kind)||!text(a.prompt)||!num(a.target)||!list(a.card_ids,1,24)||!list(a.options,2,8)||new Set(a.card_ids).size!==a.card_ids.length||!a.card_ids.every(v=>id(v)&&ids.has(v))||!a.options.every(o=>object(o,['label','feedback','correct'])&&text(o.label)&&text(o.feedback)&&typeof o.correct==='boolean'))return {valid:false,missing:false};
      activities.add(a.id);
    }
    return {valid:m.worksheet.every(v=>text(v)),missing:false};
  } catch {return {valid:false,missing:false};}
}
const node=(doc,tag,text='',cls='')=>{const n=doc.createElement(tag);n.textContent=text;n.className=cls;return n;};
const button=(doc,label,fn)=>{const b=node(doc,'button',label);b.type='button';b.onclick=fn;return b;};
// Original geometric illustrations: every SVG tag and attribute is authored here, never supplied by media.
export function illustration(doc,type) {
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const [k,v] of Object.entries({viewBox:'0 0 100 100',width:'100',height:'100',fill:'none',stroke:'currentColor','stroke-width':'3','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(k,v);
  const shape=(tag,attrs)=>{const n=doc.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));svg.append(n);};
  const line=(x1,y1,x2,y2)=>shape('line',{x1,y1,x2,y2});
  const circle=(cx,cy,r)=>shape('circle',{cx,cy,r});
  const rect=(x,y,width,height)=>shape('rect',{x,y,width,height,rx:3});
  switch(type){
    case 'pencil':shape('polygon',{points:'20,78 25,58 67,16 82,31 40,73'});line(25,58,40,73);line(20,78,31,75);line(61,22,76,37);break;
    case 'book':shape('path',{d:'M50 25 Q30 12 12 23 V78 Q30 67 50 80 Q70 67 88 78 V23 Q70 12 50 25 V80'});line(22,35,39,36);line(61,36,78,35);break;
    case 'seed':shape('ellipse',{cx:50,cy:50,rx:22,ry:33,transform:'rotate(30 50 50)'});shape('path',{d:'M38 72 Q58 48 57 26'});break;
    case 'plant':line(50,84,50,24);shape('path',{d:'M50 55 Q12 55 18 25 Q47 23 50 55 M50 68 Q84 65 84 37 Q52 35 50 68'});line(25,85,75,85);break;
    case 'person':circle(50,24,13);shape('path',{d:'M25 83 V64 Q25 45 50 45 Q75 45 75 64 V83 Z'});break;
    case 'water':shape('path',{d:'M50 10 Q15 50 22 70 Q29 94 52 90 Q89 84 78 54 Z M35 66 Q33 77 47 79'});break;
    case 'box':shape('polygon',{points:'15,30 50,12 85,30 85,73 50,91 15,73'});line(15,30,50,49);line(50,49,85,30);line(50,49,50,91);line(32,21,67,40);break;
    case 'grid':rect(12,12,76,76);for(const v of [31,50,69]){line(12,v,88,v);line(v,12,v,88);}break;
    case 'meeting':shape('ellipse',{cx:50,cy:62,rx:28,ry:16});for(const [x,y] of [[20,30],[50,16],[80,30]]){circle(x,y,8);line(x,y+9,x,y+25);}break;
    case 'emotion':circle(50,50,37);circle(37,40,2);circle(63,40,2);shape('path',{d:'M33 62 Q50 77 67 62'});break;
    default:rect(20,20,60,60);
  }
  return svg;
}
export function renderCard(doc,c,index) {
  const card=node(doc,'article','','media-card');card.dataset.cardId=c.id;
  card.append(illustration(doc,c.visual),node(doc,'h3',`${index+1}. ${c.label}`),node(doc,'p',c.text),node(doc,'p',`Nilai: ${c.value}`,'card-value'));
  return card;
}
export function renderPositionMap(doc,cards) {
  const wrap=node(doc,'figure','','position-map');wrap.append(node(doc,'figcaption','Peta posisi kartu · sumbu X / Y 0–100. Nomor merujuk pada kartu.'));
  const map=node(doc,'div','','map-plane');map.setAttribute('role','img');map.setAttribute('aria-label',cards.map((c,i)=>`${i+1}. ${c.label}: X ${c.x}, Y ${c.y}`).join('; '));
  cards.forEach((c,i)=>{const mark=node(doc,'span',String(i+1),'map-marker');mark.style.left=c.x+'%';mark.style.top=(100-c.y)+'%';map.append(mark);});wrap.append(map);
  const list=node(doc,'ol','','map-coordinates');cards.forEach(c=>list.append(node(doc,'li',`${c.label}: X ${c.x}, Y ${c.y}`)));wrap.append(list);return wrap;
}
export function optionResult(activity,index) {
  const o=activity.options[index];
  if(!o)return '';
  return (activity.kind==='deliberate'?'Pilihan untuk dibahas, bukan nilai moral. ':o.correct?'Sesuai. ':'Belum sesuai; amati kembali dan coba lagi. ')+o.feedback;
}
export function renderMedia(doc,media) {
  if(!validateMedia(media).valid)throw Error('Media tidak valid.');
  const root=node(doc,'div','','media-interactive'),progress=node(doc,'p','','activity-progress'),stage=node(doc,'div','','activity-stage');
  progress.setAttribute('role','status');let current=0;const completed=new Set();
  const draw=(focusPrompt=false)=>{
    stage.replaceChildren();const a=media.activities[current];
    progress.textContent=`Aktivitas ${current+1} dari ${media.activities.length} · ${completed.size} sudah dijelajahi`;
    const heading=node(doc,'h2',a.prompt);heading.setAttribute('tabindex','-1');stage.append(heading);
    const refs=node(doc,'div','','media-cards activity-cards');
    media.cards.forEach((c,i)=>{if(a.card_ids.includes(c.id))refs.append(renderCard(doc,c,i));});stage.append(refs);
    const feedback=node(doc,'p','','activity-feedback');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
    const options=node(doc,'div','','controls activity-options');
    a.options.forEach((o,i)=>options.append(button(doc,o.label,()=>{feedback.textContent=optionResult(a,i);completed.add(a.id);progress.textContent=`Aktivitas ${current+1} dari ${media.activities.length} · ${completed.size} sudah dijelajahi`;})));
    if(a.kind==='count'){
      let count=0;const counter=node(doc,'div','','seed-counter'),value=node(doc,'output','0'),seeds=node(doc,'div','','count-seeds');
      value.setAttribute('aria-live','polite');
      const change=delta=>{count=Math.max(0,Math.min(100,count+delta));value.textContent=String(count);seeds.replaceChildren();for(let i=0;i<count;i++)seeds.append(illustration(doc,'seed'));feedback.textContent='';};
      counter.append(button(doc,'Kurangi satu',()=>change(-1)),value,button(doc,'Tambah satu',()=>change(1)),button(doc,'Periksa hitungan',()=>{feedback.textContent=count===a.target?'Hitungan sesuai. Ceritakan caramu menghitung.':'Belum sesuai; hitung satu per satu lalu coba lagi.';if(count===a.target)completed.add(a.id);progress.textContent=`Aktivitas ${current+1} dari ${media.activities.length} · ${completed.size} sudah dijelajahi`;}),seeds);stage.append(counter);
    }
    stage.append(options,feedback);
    const reveal=button(doc,'Lihat petunjuk / pembahasan',()=>{feedback.textContent=a.kind==='deliberate'?'Semua pilihan dapat dibahas. Dengarkan alasan teman; tidak ada penilaian moral.':a.kind==='count'?`Target hitungan: ${a.target}. Coba susun dan hitung kembali.`:a.options.filter(o=>o.correct).map(o=>o.label+' — '+o.feedback).join('\n')||'Diskusikan alasanmu bersama guru.';});
    reveal.className='screen-only';stage.append(reveal);
    if(focusPrompt)heading.focus();
  };
  const navigation=node(doc,'div','','controls screen-only');
  navigation.append(button(doc,'Sebelumnya',()=>{current=(current+media.activities.length-1)%media.activities.length;draw(true);}),button(doc,'Berikutnya',()=>{current=(current+1)%media.activities.length;draw(true);}),button(doc,'Reset aktivitas',()=>{completed.clear();current=0;draw(true);}));
  root.append(progress,stage,navigation);
  const deck=node(doc,'details','','card-deck');deck.append(node(doc,'summary','Jelajahi semua kartu'));
  const deckControls=node(doc,'div','','controls screen-only'),single=node(doc,'div');let cardIndex=0;
  const showCard=()=>single.replaceChildren(renderCard(doc,media.cards[cardIndex],cardIndex));
  deckControls.append(button(doc,'Kartu sebelumnya',()=>{cardIndex=(cardIndex+media.cards.length-1)%media.cards.length;showCard();}),button(doc,'Kartu berikutnya',()=>{cardIndex=(cardIndex+1)%media.cards.length;showCard();}));showCard();deck.append(deckControls,single);root.append(deck,renderPositionMap(doc,media.cards));draw();return root;
}
// Separate static student print: no feedback, correct flags, target or teacher guide.
export function renderStudentSheet(doc,media,mode='worksheet') {
  if(!validateMedia(media).valid)throw Error('Media tidak valid.');
  const root=node(doc,'div','','student-sheet');root.append(node(doc,'h2',mode==='worksheet'?'LKPD · Amati, coba, dan jelaskan':'Media murid · Kartu dan aktivitas'));
  root.append(node(doc,'p','Nama / kelompok: ____________________    Tanggal: ____________________'));
  media.worksheet.forEach((prompt,i)=>{const item=node(doc,'div','','worksheet-item');item.append(node(doc,'h3',`${i+1}. ${prompt}`),node(doc,'div','Ruang jawaban / gambar / alasan:','answer-space'));root.append(item);});
  media.activities.forEach((a,i)=>{const item=node(doc,'div','','worksheet-item');item.append(node(doc,'h3',`Aktivitas ${i+1}: ${a.prompt}`),node(doc,'p','Gunakan kartu: '+a.card_ids.map(id=>media.cards.find(c=>c.id===id).label).join(', ')));
    const list=node(doc,'ul');a.options.forEach(o=>list.append(node(doc,'li','□ '+o.label)));item.append(list,node(doc,'div','Pilihan / hitungan dan alasanku:','answer-space'));root.append(item);});
  const cards=node(doc,'div','','media-cards printable-cards');media.cards.forEach((c,i)=>cards.append(renderCard(doc,c,i)));root.append(cards,renderPositionMap(doc,media.cards));return root;
}
