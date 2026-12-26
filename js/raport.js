// Documente cu formă pentru Excel, PDF și Tipărire (același model: antet firmă, titlu, secțiuni, total)
import{xlsxDoc,descarca}from'./excel.js';
export const FIRMA='AYT HALAL MEAT';   // ← numele firmei din antetul documentelor
const NUM=/^-?\d+([.,]\d+)?$/,esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const p2=n=>String(n).padStart(2,'0'),acum=()=>{const d=new Date();return p2(d.getDate())+'.'+p2(d.getMonth()+1)+'.'+d.getFullYear()+' '+p2(d.getHours())+':'+p2(d.getMinutes());};
const user=()=>{try{const x=JSON.parse(localStorage.getItem('user')||localStorage.getItem('u')||'{}');return x.utilizator||x.user||'';}catch(e){return'';}};
export const subDefault=extra=>[extra,'Generat: '+acum()+(user()?' · '+user():'')].filter(Boolean).join('   ·   ');
// ---- tabel HTML din pagină → document
export function docDinTabel(t,titlu,extra){
  const val=c=>{const i=c.querySelector('input:not([type=checkbox]),select');return String(i?(i.tagName==='SELECT'&&i.selectedOptions[0]?i.selectedOptions[0].textContent:i.value):(c.querySelector('input[type=checkbox]')?(c.querySelector('input').checked?'da':''):c.textContent)).replace(/\s+/g,' ').trim();};
  const hr=t.tHead?[...t.tHead.rows[t.tHead.rows.length-1].cells]:[],cap=hr.map(val),rw=[],tot=[];
  const line=r=>[...r.cells].map(val);
  [...t.tBodies].forEach(b=>[...b.rows].filter(r=>!r.hidden&&r.offsetParent!==null&&!r.classList.contains('tt')&&r.cells.length>=Math.max(2,cap.length-1)).forEach(r=>rw.push(line(r))));
  if(t.tFoot)[...t.tFoot.rows].forEach(r=>tot.push(line(r)));
  const keep=cap.map((c,j)=>c!==''||rw.some(x=>(x[j]||'')!==''));   // coloane fără antet și fără text (ex. butonul ✕) se elimină
  const f=a=>a.filter((_,j)=>keep[j]);
  return{firma:FIRMA,titlu,sub:subDefault(extra),sectiuni:[{cap:f(cap),randuri:rw.map(f),total:tot.map(f)}]};}
const fisier=d=>String(d.titlu||'raport').replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,' ').trim().slice(0,60)+'_'+new Date().toISOString().slice(0,10);
const CSS='.doc{font-family:Helvetica,Arial,sans-serif;color:#0f172a;font-size:12px;line-height:1.35}.doc *{box-sizing:border-box}.doc .bn{background:#12304f;color:#fff;padding:16px 20px;border-radius:10px}.doc .fn{font-size:11px;letter-spacing:.2em;opacity:.8}.doc .tt{font-size:21px;font-weight:700;margin-top:4px}.doc .mt{color:#64748b;margin:9px 2px 4px;font-size:11px}.doc h3{margin:20px 0 7px;font-size:14px;color:#12304f;border-bottom:2px solid #1f6feb;padding-bottom:4px}.doc table{border-collapse:collapse;width:100%;margin:0 0 4px}.doc th{background:#1f6feb;color:#fff;padding:7px 8px;text-align:left;font-weight:600;font-size:11px}.doc td{padding:6px 8px;border-bottom:1px solid #e2e8f0}.doc tr:nth-child(even) td{background:#f4f7fb}.doc .r{text-align:right;white-space:nowrap}.doc tr.tot td{background:#dce6f2;font-weight:700;border-top:2px solid #12304f}.doc .nt{color:#64748b;font-size:11px;margin:4px 2px}.doc .ft{margin-top:20px;padding-top:8px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:10px;text-align:center}.doc tr{page-break-inside:avoid}';
export function docHtml(d){let h='<style>'+CSS+'</style><div class="doc"><div class="bn"><div class="fn">'+esc(d.firma||FIRMA)+'</div><div class="tt">'+esc(d.titlu)+'</div></div><div class="mt">'+esc(d.sub||'')+'</div>';
  d.sectiuni.forEach(s=>{if(s.titlu)h+='<h3>'+esc(s.titlu)+'</h3>';
    const nr=s.cap.map((_,j)=>{const v=s.randuri.map(x=>String(x[j]??'').trim()).filter(Boolean);return v.length>0&&v.filter(x=>NUM.test(x)).length>=v.length*.7;});
    h+='<table><thead><tr>'+s.cap.map((c,j)=>'<th'+(nr[j]?' class="r"':'')+'>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+(s.randuri.length?s.randuri.map(r=>'<tr>'+s.cap.map((_,j)=>'<td'+(nr[j]?' class="r"':'')+'>'+esc(r[j]??'')+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+s.cap.length+'" style="color:#94a3b8">Nicio înregistrare</td></tr>')+(s.total||[]).map(r=>'<tr class="tot">'+s.cap.map((_,j)=>'<td'+(nr[j]?' class="r"':'')+'>'+esc(r[j]??'')+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(s.note?'<div class="nt">'+esc(s.note)+'</div>':'');});
  return h+'<div class="ft">'+esc(d.firma||FIRMA)+' · document generat din sistem</div></div>';}
export function tipareste(d){const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.append(f);const w=f.contentWindow.document;w.open();
  w.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc(fisier(d))+'</title><style>@page{size:A4;margin:12mm}body{margin:0}</style></head><body>'+docHtml(d)+'</body></html>');w.close();
  setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print();}catch(e){alert(e.message);}setTimeout(()=>f.remove(),4000);},400);}
export function excelDoc(d){descarca(xlsxDoc(d),fisier(d)+'.xlsx');}
const lib=u=>new Promise((ok,er)=>{if(document.querySelector('script[src="'+u+'"]'))return ok();const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>er(new Error('Biblioteca PDF nu a putut fi încărcată (este nevoie de internet).'));document.head.append(s);});
export async function pdf(d){await lib('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');await lib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  const host=document.createElement('div');host.style.cssText='position:fixed;left:-10000px;top:0;width:794px;background:#fff;padding:24px;box-sizing:border-box';host.innerHTML=docHtml(d);document.body.append(host);
  try{const cv=await window.html2canvas(host,{scale:2,backgroundColor:'#ffffff'}),{jsPDF}=window.jspdf,doc=new jsPDF('p','pt','a4'),pw=doc.internal.pageSize.getWidth(),ph=doc.internal.pageSize.getHeight(),m=24,w=pw-2*m,sc=w/cv.width,sl=Math.floor((ph-2*m)/sc);
    for(let y=0,pg=0;y<cv.height;y+=sl,pg++){const c2=document.createElement('canvas');c2.width=cv.width;c2.height=Math.min(sl,cv.height-y);const g=c2.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c2.width,c2.height);g.drawImage(cv,0,y,cv.width,c2.height,0,0,cv.width,c2.height);if(pg)doc.addPage();doc.addImage(c2.toDataURL('image/jpeg',.92),'JPEG',m,m,w,c2.height*sc);}
    const blob=doc.output('blob'),nume=fisier(d)+'.pdf',file=new File([blob],nume,{type:'application/pdf'});
    if(/Mobi|Android|iPhone|iPad/.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:d.titlu});return;}catch(e){if(e.name==='AbortError')return;}}
    descarca(blob,nume);}finally{host.remove();}}
// bară cu 3 butoane: Excel / PDF / Tipărește; get() întoarce documentul în momentul apăsării
export function bara(get){const d=document.createElement('div');d.className='xr';
  [['⭳ Excel',x=>excelDoc(x)],['📄 PDF',x=>pdf(x)],['🖨 Tipărește',x=>tipareste(x)]].forEach(([t,fn])=>{const b=document.createElement('button');b.className='btn s';b.type='button';b.textContent=t;b.onclick=async()=>{const o=b.textContent;try{const x=get();if(!x)return;b.disabled=true;b.textContent='…';await fn(x);}catch(e){alert(e.message);}finally{b.disabled=false;b.textContent=o;}};d.append(b);});return d;}
