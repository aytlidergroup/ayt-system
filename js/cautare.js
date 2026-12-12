// Căutare „conține”: litera/textul poate fi oriunde în nume (fără diacritice, fără majuscule)
export const nrm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export const gaseste=(a,q,f=x=>x)=>{q=nrm(q).trim();return q?a.filter(x=>nrm(f(x)).includes(q)):a;};
export function combo(host,{items=[],text=x=>x,placeholder='',onPick=()=>{}}){
  host.className='cb';host.innerHTML='<input autocomplete="off"><div class="cbl" hidden></div>';
  const inp=host.firstChild,box=host.lastChild;inp.placeholder=placeholder;let cur=null,all=items,hi=0,shown=[];
  const mark=()=>[...box.children].forEach((d,i)=>d.classList.toggle('on',i===hi));
  const draw=()=>{shown=gaseste(all,inp.value,text).slice(0,60);hi=0;box.innerHTML='';
    if(!shown.length)box.innerHTML='<div class="none">Niciun rezultat</div>';
    shown.forEach(x=>{const d=document.createElement('div');d.textContent=text(x);d.onpointerdown=e=>{e.preventDefault();pick(x);};box.append(d);});mark();box.hidden=false;};
  const pick=x=>{cur=x;inp.value=text(x);box.hidden=true;onPick(x);};
  inp.oninput=()=>{if(cur){cur=null;onPick(null);}draw();};
  inp.onfocus=()=>{inp.select();draw();};
  inp.onblur=()=>setTimeout(()=>{box.hidden=true;},120);
  inp.onkeydown=e=>{if(e.key==='Enter'&&!box.hidden&&shown[hi]){e.preventDefault();pick(shown[hi]);}
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();hi=Math.max(0,Math.min(shown.length-1,hi+(e.key==='ArrowDown'?1:-1)));mark();}};
  return{get:()=>cur,setItems:a=>{all=a;cur=null;inp.value='';},clear:()=>{cur=null;inp.value='';},set:x=>pick(x)};}
