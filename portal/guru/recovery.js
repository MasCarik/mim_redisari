import {blank,fields,kinds,legacyPayloadSupported} from './model.js';
import {catalogue,validateTemplate,computeTotals} from './catalog.js';

export function documentPayloadSupported(p){
 if(!p||typeof p!=='object'||Array.isArray(p))return false;
 if(Object.hasOwn(p,'template_id')||Object.hasOwn(p,'template_version')){try{validateTemplate(p);return true;}catch{return false;}}
 return legacyPayloadSupported(p)&&Object.keys(p).every(k=>k==='kind'||Object.hasOwn(fields,k));
}

// Keep every source leaf for explicit review, never stringify non-text into an editable field.
export function recoveryLeaves(value,path='payload'){
 if(value&&typeof value==='object'&&Object.keys(value).length)return Object.entries(value).flatMap(([k,v])=>recoveryLeaves(v,path+'.'+k));
 return [{path,value}];
}
export function recoverPayload(source,target){
 const payload=structuredClone(target),mapped=[];
 const catalog=Object.hasOwn(payload,'template_id');
 const copy=(value,path,dest,key)=>{
  if(typeof value!=='string')return;
  const previous=dest[key];dest[key]=value;
  // Catalog must be ready for its strict editor. Invalid strings remain in the local source panel.
  if(catalog){try{computeTotals(payload);}catch{dest[key]=previous;return;}}
  mapped.push(path);
 };
 if(source&&typeof source==='object'&&!Array.isArray(source)){
  if(catalog){
   const d=catalogue.find(d=>d.id===payload.template_id);
   copy(source.title,'payload.title',payload,'title');
   // Identity comes from the explicitly chosen assignment, not a malformed snapshot.
   for(const f of d.fields)if(!f.readOnly&&!f.computed)copy(source.values?.[f.key],'payload.values.'+f.key,payload.values,f.key);
   for(const t of d.tables){
    if(t.printOnly||!Array.isArray(source.tables?.[t.key]))continue;
    for(const [i,row] of source.tables[t.key].entries()){
     if(payload.tables[t.key].length>=t.maxRows)break;
     const candidate=Object.fromEntries(t.columns.map(c=>[c.key,'']));
     payload.tables[t.key].push(candidate);
     for(const c of t.columns)if(!c.computed&&!c.readOnly)copy(row?.[c.key],`payload.tables.${t.key}.${i}.${c.key}`,candidate,c.key);
    }
   }
  }else for(const k of Object.keys(fields))copy(source[k],'payload.'+k,payload,k);
 }
 return {payload:catalog?computeTotals(payload):payload,mapped,unmapped:recoveryLeaves(source).filter(leaf=>!mapped.includes(leaf.path))};
}
export function recoveryTarget(kind){if(!Object.hasOwn(kinds,kind))throw Error('validation');return blank(kind);}
