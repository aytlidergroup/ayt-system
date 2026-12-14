// Mutarea blocurilor (mouse + touch) trăgând de mânerul ⠿ din partea de sus a fiecărui bloc.
// Blocurile pot fi mutate în sus/jos/stânga/dreapta și între coloane; ordinea se salvează pe utilizator.
const user=()=>{try{return JSON.parse(localStorage.getItem('u')||'{}').utilizator||'';}catch(e){return'';}};
export function mutabil(conts,{key,item='.glass',onEnd}={}){
  conts=[].concat(conts).filter(Boolean);
  const items=c=>[...c.children].filter(x=>x.matches(item)&&!x.classList.contains('ph'));
  conts.forEach((c,ci)=>items(c).forEach((x,i)=>{if(!x.dataset.mid)x.dataset.mid=ci+'.'+i;}));
  const total=conts.reduce((a,c)=>a+items(c).length,0),SK=key?'ord:'+user()+':'+key+'#'+total:null;
  if(SK){let sv=null;try{sv=JSON.parse(localStorage.getItem(SK));}catch(e){}
    if(Array.isArray(sv)){const all={};conts.forEach(c=>items(c).forEach(x=>all[x.dataset.mid]=x));const placed=new Set();
      const seq=sv.map(ids=>(ids||[]).map(id=>all[id]).filter(x=>x&&!placed.has(x)&&placed.add(x)));
      const rest=conts.map(c=>items(c).filter(x=>!placed.has(x)));
      conts.forEach((c,ci)=>[...(seq[ci]||[]),...rest[ci]].forEach(x=>c.append(x)));}}
  const save=()=>{if(SK)try{localStorage.setItem(SK,JSON.stringify(conts.map(c=>items(c).map(x=>x.dataset.mid))));}catch(e){}};
  function drag(e,x,g){if(e.button>0)return;e.preventDefault();const r=x.getBoundingClientRect(),sx=e.clientX,sy=e.clientY,ox=sx-r.left,oy=sy-r.top;let on=false,ph=null,ly=sy,raf=0;
    try{g.setPointerCapture(e.pointerId);}catch(_){}
    const place=(px,py)=>{const t=document.elementFromPoint(px,py);
      const c=conts.find(c=>t&&c.contains(t))||conts.find(c=>{const q=c.getBoundingClientRect();return px>=q.left&&px<=q.right&&py>=q.top-30&&py<=q.bottom+30;});if(!c)return;
      let before=null;for(const s of items(c)){if(s===x)continue;const q=s.getBoundingClientRect();if(py<q.top+q.height/2||(py<q.bottom&&px<q.left+q.width/2)){before=s;break;}}
      if(ph.parentNode!==c||ph.nextElementSibling!==before)c.insertBefore(ph,before);};
    const tick=()=>{if(!on)return;if(ly<80)scrollBy(0,-14);else if(ly>innerHeight-80)scrollBy(0,14);raf=requestAnimationFrame(tick);};
    const mv=ev=>{if(!on){if(Math.hypot(ev.clientX-sx,ev.clientY-sy)<6)return;on=true;window._mutDrag=true;ph=document.createElement('div');ph.className='ph';ph.style.height=r.height+'px';x.parentNode.insertBefore(ph,x);
        x.classList.add('drag');x.style.cssText+=';position:fixed;z-index:1000;pointer-events:none;margin:0;width:'+r.width+'px;';tick();}
      x.style.left=(ev.clientX-ox)+'px';x.style.top=(ev.clientY-oy)+'px';ly=ev.clientY;place(ev.clientX,ev.clientY);};
    const up=()=>{g.removeEventListener('pointermove',mv);g.removeEventListener('pointerup',up);g.removeEventListener('pointercancel',up);cancelAnimationFrame(raf);
      window._mutDrag=false;if(on){on=false;x.classList.remove('drag');['position','z-index','pointer-events','width','left','top','margin'].forEach(p=>x.style.removeProperty(p));ph.replaceWith(x);save();if(onEnd)onEnd();}};
    g.addEventListener('pointermove',mv);g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);}
  conts.forEach(c=>items(c).forEach(x=>{if(x.querySelector(':scope>.grip'))return;const g=document.createElement('span');g.className='grip';g.textContent='⠿';g.title='Mută blocul (trageți)';x.append(g);g.onpointerdown=e=>drag(e,x,g);}));}
