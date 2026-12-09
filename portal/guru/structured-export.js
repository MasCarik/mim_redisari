// One allowlisted projection shared by DOCX, XLSX and browser print. No network.
import {catalogue,identityFields,validateTemplate} from './catalog.js';
import {clean,xml,zipStore,exportLines} from './exporter.js';
const paragraph=text=>({text:clean(text)});
export function exportBlocks(row,options={}) {
 if(!row.payload?.template_id)return exportLines(row,options).map(paragraph);
 const p=row.payload;validateTemplate(p);
 const current=catalogue.find(d=>d.id===p.template_id&&d.version===p.template_version);
 const archived=row.snapshot?.template;
 if(!options.unsaved&&(!archived||archived.format!=='guru-catalog-v1'||archived.id!==p.template_id||archived.version!==p.template_version))throw Error('Snapshot template katalog tidak didukung.');
 const d=options.unsaved?current:archived;
 // Fail closed on unsupported archive layouts; never silently render a different template.
 if(JSON.stringify(d.fields?.map(f=>f.key))!==JSON.stringify(current.fields.map(f=>f.key))||JSON.stringify(d.tables?.map(t=>[t.key,t.columns.map(c=>c.key),!!t.printOnly,t.blankRows||0]))!==JSON.stringify(current.tables.map(t=>[t.key,t.columns.map(c=>c.key),!!t.printOnly,t.blankRows||0])))throw Error('Layout snapshot katalog tidak didukung.');
 const blocks=[paragraph(d.title),paragraph(p.title),paragraph('DRAFT · BELUM DIREVIEW · '+(options.unsaved?'BELUM DISIMPAN; identitas draf lokal, bukan snapshot server':options.history?'ARSIP IMMUTABLE versi '+row.version:'Versi tersimpan '+row.version)),paragraph('Identitas diisi sendiri, belum diverifikasi.'),...identityFields.map(f=>paragraph(f.label+': '+p.identity[f.key])),paragraph(d.help||''),...d.fields.flatMap(f=>[paragraph(f.label),paragraph(p.values[f.key])])];
 for(const t of d.tables){
  const bound=current.tables.find(x=>x.key===t.key);
  const rows=t.printOnly?Array.from({length:bound.blankRows},()=>t.columns.map(()=>'')):p.tables[t.key].map(r=>t.columns.map(c=>clean(r[c.key])));
  if(rows.length>bound.maxRows)throw Error('Batas baris ekspor.');
  blocks.push(paragraph(t.label));if(t.printOnly)blocks.push(paragraph('Lembar kosong untuk pengisian offline; jangan unggah data individu.'));
  blocks.push({headers:t.columns.map(c=>clean(c.label)),rows});
 }
 const r=row.snapshot?.references;
 blocks.push(paragraph('Referensi '+(options.unsaved?'workspace terkini':'snapshot server')+' · versi '+(r?.version||'—')));
 for(const limit of r?.payload?.limits||[])blocks.push(paragraph(limit));
 for(const s of r?.payload?.sources||[])for(const text of [s.title,s.url,'Tingkat verifikasi: '+s.verificationlevel,...(s.limits||[]),s.identityEvidence?.resolution||''])blocks.push(paragraph(text));
 blocks.push(...['CP diisi manual dari sumber yang diperiksa; bukan korpus CP resmi.','Format adaptif, bukan bukti pelaksanaan, kepatuhan atau pengesahan.','Tanda tangan guru: ____________________','Tanda tangan pemeriksa: ____________________','Tidak ada persetujuan atau pemeriksaan yang dinyatakan.'].map(paragraph));
 return blocks;
}
const declaration='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const relNS='http://schemas.openxmlformats.org/package/2006/relationships';
const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument';
function packageFiles(part,type){return {'[Content_Types].xml':declaration+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/'+part+'" ContentType="'+type+'"/></Types>','_rels/.rels':declaration+'<Relationships xmlns="'+relNS+'"><Relationship Id="rId1" Type="'+office+'" Target="'+part+'"/></Relationships>'};}
const wp=text=>String(text).split(/\r\n|\r|\n/).map(line=>'<w:p><w:r><w:t xml:space="preserve">'+xml(line)+'</w:t></w:r></w:p>').join('');
export function structuredDocx(row,options){
 const body=exportBlocks(row,options).map(b=>b.headers?'<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblLayout w:type="fixed"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(k=>'<w:'+k+' w:val="single" w:sz="4"/>').join('')+'</w:tblBorders></w:tblPr><w:tblGrid>'+b.headers.map(()=>'<w:gridCol w:w="'+Math.floor(9638/b.headers.length)+'"/>').join('')+'</w:tblGrid>'+[b.headers,...b.rows].map((r,i)=>'<w:tr><w:trPr>'+(i===0?'<w:tblHeader/>':'<w:trHeight w:val="360" w:hRule="atLeast"/>')+'</w:trPr>'+r.map(c=>'<w:tc><w:tcPr><w:tcW w:w="'+Math.floor(5000/r.length)+'" w:type="pct"/></w:tcPr>'+wp(c)+'</w:tc>').join('')+'</w:tr>').join('')+'</w:tbl>':wp(b.text)).join('');
 return zipStore({...packageFiles('word/document.xml','application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'),'word/document.xml':declaration+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>'});
}
const column=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
export function xlsx(row,options){
 const rows=exportBlocks(row,options).flatMap(b=>b.headers?[b.headers,...b.rows]:[ [b.text] ]),max=Math.max(...rows.map(r=>r.length));
 const files=packageFiles('xl/workbook.xml','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml');
 files['[Content_Types].xml']=files['[Content_Types].xml'].replace('</Types>','<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
 files['xl/workbook.xml']=declaration+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Dokumen Guru" sheetId="1" r:id="rId1"/></sheets></workbook>';
 files['xl/_rels/workbook.xml.rels']=declaration+'<Relationships xmlns="'+relNS+'"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
 files['xl/styles.xml']=declaration+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="1"><xf fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>';
 // inlineStr is mandatory for EVERY cell, including numeric/computed/formula-looking text.
 files['xl/worksheets/sheet1.xml']=declaration+'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:'+column(max-1)+rows.length+'"/><cols><col min="1" max="'+max+'" width="32" customWidth="1"/></cols><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((c,j)=>'<c r="'+column(j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(c)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
 return zipStore(files);
}
export function renderExportPreview(target,row,options){
 target.replaceChildren();
 for(const b of exportBlocks(row,options)){
  if(!b.headers){const p=document.createElement('p');p.textContent=b.text;target.append(p);continue;}
  const wrap=document.createElement('div');wrap.className='table-scroll';const table=document.createElement('table'),head=document.createElement('thead'),body=document.createElement('tbody');
  for(const [i,r]of [b.headers,...b.rows].entries()){const tr=document.createElement('tr');for(const value of r){const cell=document.createElement(i===0?'th':'td');cell.textContent=value;if(i===0)cell.scope='col';tr.append(cell);}(i===0?head:body).append(tr);}
  table.append(head,body);wrap.append(table);target.append(wrap);
 }
}
