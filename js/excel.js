// Export Excel (.xlsx real, fără biblioteci externe): exportTable(tabel, nume)
const enc=new TextEncoder();
const crcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
const crc=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=crcT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0;};
const MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
function zip(files){const parts=[],cd=[];let off=0;
  files.forEach(f=>{const n=enc.encode(f.name),c=crc(f.data),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(12,0x21,true);h.setUint32(14,c,true);h.setUint32(18,f.data.length,true);h.setUint32(22,f.data.length,true);h.setUint16(26,n.length,true);
    parts.push(new Uint8Array(h.buffer),n,f.data);
    const d=new DataView(new ArrayBuffer(46));d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x0800,true);d.setUint16(14,0x21,true);d.setUint32(16,c,true);d.setUint32(20,f.data.length,true);d.setUint32(24,f.data.length,true);d.setUint16(28,n.length,true);d.setUint32(42,off,true);
    cd.push(new Uint8Array(d.buffer),n);off+=30+n.length+f.data.length;});
  const cds=cd.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cds,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cd,new Uint8Array(e.buffer)],{type:MIME});}
const X=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
const col=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;};
export function xlsxBlob(rows,name){
  const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const sheet=H+'<worksheet xmlns="'+NS+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="34" customWidth="1"/><col min="2" max="80" width="15" customWidth="1"/></cols><sheetData>'+
    rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>{const ref=col(j)+(i+1);if(v===''||v==null)return'';if(typeof v==='number'&&isFinite(v))return'<c r="'+ref+'"><v>'+v+'</v></c>';return'<c r="'+ref+'" t="inlineStr"'+(i===0?' s="1"':'')+'><is><t xml:space="preserve">'+X(v)+'</t></is></c>';}).join('')+'</row>').join('')+'</sheetData></worksheet>';
  const styles=H+'<styleSheet xmlns="'+NS+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const sn=X(String(name||'Raport').replace(/[\[\]:*?\/\\]/g,' ').slice(0,31)||'Raport');
  const f=(n,s)=>({name:n,data:enc.encode(s)});
  return zip([
    f('[Content_Types].xml',H+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'),
    f('_rels/.rels',H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),
    f('xl/workbook.xml',H+'<workbook xmlns="'+NS+'" xmlns:r="'+R+'"><sheets><sheet name="'+sn+'" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    f('xl/_rels/workbook.xml.rels',H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'),
    f('xl/styles.xml',styles),f('xl/worksheets/sheet1.xml',sheet)]);}
const nr=s=>{const t=String(s).trim().replace(',','.');return /^-?(0|[1-9]\d*)(\.\d+)?$/.test(t)?+t:String(s).trim();};
export function exportRows(rows,name){const b=xlsxBlob(rows,name),a=document.createElement('a');a.href=URL.createObjectURL(b);
  a.download=String(name||'raport').replace(/[\\/:*?"<>|]+/g,'-').trim()+'_'+new Date().toISOString().slice(0,10)+'.xlsx';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);}
export function exportTable(t,name){const val=c=>{const i=c.querySelector('input:not([type=checkbox]),select');return i?i.value:(c.querySelector('input[type=checkbox]')?(c.querySelector('input').checked?'da':''):c.textContent);},rows=[];
  const push=(r,head)=>{const o=[];[...r.cells].forEach(c=>{const v=val(c);o.push(head?String(v).trim():nr(v));for(let k=1;k<(c.colSpan||1);k++)o.push('');});rows.push(o);};
  if(t.tHead)[...t.tHead.rows].forEach(r=>push(r,true));
  [...t.tBodies].forEach(b=>[...b.rows].filter(r=>!r.hidden&&r.offsetParent!==null).forEach(r=>push(r,false)));
  if(t.tFoot)[...t.tFoot.rows].forEach(r=>push(r,false));
  exportRows(rows,name);}
