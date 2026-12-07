// Minimal OOXML writer, ZIP STORE only. No dependency, CDN, macros, HTML or external links.
// Bounded plain-text draft only; never receives the whole conversation.
import {limits,isSensitive} from './bu-kamad-policy.js';
export const wordMime='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const encoder=new TextEncoder();
export const escapeXML=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/[&<>"']/g,c=>String.fromCharCode(38)+({'&':'amp','<':'lt','>':'gt','"':'quot',"'":'apos'}[c])+';');
function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
function header(size){const data=new Uint8Array(size);return {data,view:new DataView(data.buffer)};}
export function zipStore(files){const chunks=[],central=[];let offset=0,centralSize=0;
 for(const [name,text]of Object.entries(files)){const n=encoder.encode(name),body=encoder.encode(text),crc=crc32(body),local=header(30);const v=local.view;v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,0x21,true);v.setUint32(14,crc,true);v.setUint32(18,body.length,true);v.setUint32(22,body.length,true);v.setUint16(26,n.length,true);chunks.push(local.data,n,body);
 const c=header(46),w=c.view;w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,0x21,true);w.setUint32(16,crc,true);w.setUint32(20,body.length,true);w.setUint32(24,body.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);central.push(c.data,n);centralSize+=46+n.length;offset+=30+n.length+body.length;}
 const end=header(22),e=end.view,count=Object.keys(files).length;e.setUint32(0,0x06054b50,true);e.setUint16(8,count,true);e.setUint16(10,count,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
 const out=new Uint8Array(offset+centralSize+22);let i=0;for(const part of [...chunks,...central,end.data]){out.set(part,i);i+=part.length;}return out;
}
export function createWord(material){
 if(!material||typeof material.text!=='string'||!material.text.trim()||material.text.length>limits.assistant*3||isSensitive(material.text))throw Error('Material tidak valid atau sensitif.');
 const label='Draf usulan — perlu telaah guru. '+(material.complete===true?'Kelengkapan menurut respons layanan; belum ditelaah manusia.':'BELUM LENGKAP / status kelengkapan belum diketahui. Jangan gunakan sebagai paket utuh.');
 const paragraphs=['Materi Bu Kamad',label,'Hitungan hanya diperiksa bila dinyatakan pada materi. Tidak ada klaim pengesahan, kepengarangan atau lisensi terverifikasi.','',...material.text.replaceAll('\r\n','\n').split('\n')];
 const p=text=>'<w:p><w:r><w:t xml:space="preserve">'+escapeXML(text)+'</w:t></w:r></w:p>';
 return zipStore({
 '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
 '_rels/.rels':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
 'word/document.xml':'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+paragraphs.map(p).join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>'
 });
}
export function downloadWord(material){const bytes=createWord(material),url=URL.createObjectURL(new Blob([bytes],{type:wordMime})),a=document.createElement('a');a.href=url;a.download='Bu-Kamad-materi-draf.docx';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
