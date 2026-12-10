import {unzipSync,zipSync,strFromU8,strToU8} from './vendor/fflate.js';
import {headers,questionsFromRows} from './model.js';
const xml=s=>{if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('XML tidak diizinkan.');const d=new DOMParser().parseFromString(s,'application/xml');if(d.querySelector('parsererror'))throw Error('XML Excel tidak valid.');return d;};
const text=n=>Array.from(n?.getElementsByTagName('t')||[]).map(x=>x.textContent).join('');
export function readWorkbook(bytes){
 if(bytes.byteLength>2*1024*1024)throw Error('Batas berkas Excel 2 MB.');
 let total=0;const files=unzipSync(new Uint8Array(bytes),{filter:f=>{total+=f.originalSize;if(total>8*1024*1024||f.originalSize>4*1024*1024)throw Error('Isi Excel terlalu besar.');return /^(xl\/(worksheets\/sheet1.xml|sharedStrings.xml)|\[Content_Types\].xml)$/.test(f.name);}});
 if(!files['xl/worksheets/sheet1.xml'])throw Error('Gunakan .xlsx dengan soal di lembar pertama (sheet1).');
 const shared=files['xl/sharedStrings.xml']?Array.from(xml(strFromU8(files['xl/sharedStrings.xml'])).getElementsByTagName('si')).map(text):[];
 const sheet=xml(strFromU8(files['xl/worksheets/sheet1.xml']));const nodes=Array.from(sheet.getElementsByTagName('row'));
 if(nodes.length>101)throw Error('Maksimal 100 soal.');
 const rows=nodes.map(node=>{const row=[];for(const c of node.getElementsByTagName('c')){if(c.getElementsByTagName('f').length)throw Error('Rumus Excel tidak diperbolehkan; tempel sebagai nilai.');const ref=c.getAttribute('r')||'';if(!/^[A-J][1-9][0-9]*$/.test(ref))throw Error('Gunakan kolom A–J sesuai template.');const col=ref.charCodeAt(0)-65;const type=c.getAttribute('t'),v=c.getElementsByTagName('v')[0]?.textContent||'';row[col]=type==='s'?shared[Number(v)]??'':type==='inlineStr'?text(c):v;}return row;}).filter(r=>r.some(v=>String(v).trim()));
 return questionsFromRows(rows);
}
const esc=v=>String(v).replace(/[&<>"']/g,c=>String.fromCharCode(38)+'#'+c.charCodeAt(0)+';');
export function templateWorkbook(){
 const rows=[headers,['Pecahan','Berapakah 1/2 + 1/2?','1','2','1/2','1/4','','A','Dua bagian setengah membentuk satu utuh.',1]];
 const sheet='<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t>'+esc(v)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>';
 const data={'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>','_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>','xl/workbook.xml':'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Soal" sheetId="1" r:id="rId1"/></sheets></workbook>','xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>','xl/worksheets/sheet1.xml':sheet};
 return zipSync(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,strToU8(v)])));
}
export function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
