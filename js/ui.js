// Ferestre (bule) și formulare reutilizabile: orice „Adaugă / Editează” se face într-un formular care se salvează explicit.
import{combo}from'./cautare.js';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function modal(titlu,o={}){
  const bg=document.createElement('div');bg.className='mdl-bg';
  const box=document.createElement('div');box.className='mdl'+(o.lat?' lat':'');
  box.innerHTML='<div class="mdl-h"><b></b><button class="x" type="button" title="Închide">✕</button></div><div class="mdl-b"></div><div class="err mdl-e"></div><div class="mdl-f"></div>';
  bg.append(box);document.body.append(bg);box.querySelector('b').textContent=titlu;
  const kd=e=>{if(e.key==='Escape')close();};const close=()=>{bg.remove();document.removeEventListener('keydown',kd);if(o.onClose)o.onClose();};
  document.addEventListener('keydown',kd);box.querySelector('.x').onclick=close;
  return{box,body:box.querySelector('.mdl-b'),foot:box.querySelector('.mdl-f'),err:t=>{box.querySelector('.mdl-e').textContent=t||'';},close};}
/** Formular: campuri=[{k,label,tip:'text|num|date|select|combo|check|area',req,opts,items,text,idKey,val,ro,hint}], salveaza(valori) aruncă eroare → se afișează în fereastră. */
export function formular({titlu,campuri,valori={},ok='Salvează',salveaza,lat}){
  return new Promise(res=>{
    const m=modal(titlu,{lat,onClose:()=>res(null)}),g={},grid=document.createElement('div');grid.className='mdl-g';m.body.append(grid);
    campuri.forEach(c=>{const w=document.createElement('label');w.className='mdl-l'+(c.tip==='area'||c.full?' full':'');const sp=document.createElement('span');sp.textContent=c.label+(c.req?' *':'');w.append(sp);let get,set;
      if(c.tip==='select'){const i=document.createElement('select');i.innerHTML='<option value=""></option>'+(c.opts||[]).map(o=>{const v=typeof o==='object'?o.v:o,t=typeof o==='object'?o.t:o;return'<option value="'+esc(v)+'">'+esc(t)+'</option>';}).join('');w.append(i);get=()=>i.value;set=v=>{i.value=v??'';};}
      else if(c.tip==='combo'){const h=document.createElement('div');w.append(h);let cur=null;const cb=combo(h,{items:c.items,text:c.text,placeholder:c.ph||'Căutați…',onPick:x=>{cur=x;if(c.onPick)c.onPick(x,g);}});get=()=>cur?String(cur[c.idKey||'id']):'';set=v=>{const it=(c.items||[]).find(x=>String(x[c.idKey||'id'])===String(v));if(it){cur=it;h.querySelector('input').value=c.text?c.text(it):String(it.id);}};}
      else if(c.tip==='check'){const i=document.createElement('input');i.type='checkbox';w.className='mdl-l chk';w.prepend(i);get=()=>i.checked?(c.on||'TRUE'):(c.off||'');set=v=>{i.checked=v===true||String(v).toUpperCase()==='TRUE'||String(v)===String(c.on||'TRUE');};}
      else if(c.tip==='area'){const i=document.createElement('textarea');i.rows=3;w.append(i);get=()=>i.value.trim();set=v=>{i.value=v??'';};}
      else{const i=document.createElement('input');i.type=c.tip==='date'?'date':'text';if(c.tip==='num')i.inputMode='decimal';if(c.ro)i.readOnly=true;w.append(i);get=()=>i.value.trim();set=v=>{i.value=v??'';};}
      if(c.hint){const h=document.createElement('small');h.className='mut';h.textContent=c.hint;w.append(h);}
      set(valori[c.k]!==undefined?valori[c.k]:(c.val??''));g[c.k]={get,set};grid.append(w);});
    const b=document.createElement('button');b.className='btn p';b.type='button';b.textContent=ok;
    const an=document.createElement('button');an.className='btn';an.type='button';an.textContent='Anulează';an.onclick=()=>m.close();m.foot.append(an,b);
    const val=()=>{const o={};for(const c of campuri){o[c.k]=g[c.k].get();if(c.req&&String(o[c.k]).trim()==='')throw new Error('Completați: '+c.label+'.');}return o;};
    b.onclick=async()=>{m.err('');let o;try{o=val();}catch(e){m.err(e.message);return;}b.disabled=true;
      try{await salveaza(o);res(o);m.close();}catch(e){m.err(e.message);b.disabled=false;}};
    m.box.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'){e.preventDefault();b.click();}});
    const f=m.box.querySelector('.mdl-g input:not([readonly]),.mdl-g select');if(f)f.focus();});}
export const nextId=(rows,k='id')=>rows.reduce((a,r)=>Math.max(a,+r[k]||0),0)+1;
