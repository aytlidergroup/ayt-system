import{list}from'../js/api.js';
import{LISTA}from'../js/widgeturi.js';
import{mutabil}from'../js/mutare.js';
export async function render(el,u){
  const K='w:'+u.utilizator;let act;try{act=JSON.parse(localStorage.getItem(K));}catch(e){}if(!Array.isArray(act))act=LISTA.slice();
  const cache={},load=s=>cache[s]||(cache[s]=list(s).then(x=>x.rows)),ctx={u,load};
  el.innerHTML='<h2></h2><div class="bar"><span class="mut gr" id="dt"></span><button class="btn s" id="ad">+ Adaugă widget</button></div><div id="mn" class="glass pnl mt" hidden></div><div class="wg mt" id="g"></div>';
  const $=i=>el.querySelector('#'+i);el.querySelector('h2').textContent='Bună, '+u.utilizator;
  $('dt').textContent=new Date().toLocaleDateString('ro-RO',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const M={};await Promise.all(LISTA.map(async id=>{try{M[id]=await import('../js/widgeturi/'+id+'.js');}catch(e){M[id]={titlu:id,render:x=>{x.textContent='Widget indisponibil: '+e.message;}};}}));
  const save=()=>{try{localStorage.setItem(K,JSON.stringify(act));}catch(e){}};
  function meniu(){const m=$('mn');m.innerHTML='<b>Widgeturi afișate</b>';LISTA.forEach(id=>{const l=document.createElement('label'),c=document.createElement('input');l.style.cssText='display:flex;gap:10px;align-items:center;margin-top:8px';c.type='checkbox';c.style.cssText='width:22px;height:22px;padding:0';c.checked=act.includes(id);
    c.onchange=()=>{act=c.checked?[...act,id]:act.filter(x=>x!==id);save();desen();};l.append(c,M[id].titlu);m.append(l);});}
  function desen(){const g=$('g');g.innerHTML='';if(!act.length){g.innerHTML='<p class="mut">Niciun widget. Apăsați „+ Adaugă widget”.</p>';}
    act.filter(id=>M[id]).forEach(id=>{const c=document.createElement('div');c.className='glass pnl';c.dataset.mid=id;c.innerHTML='<div class="hd"><b></b><button class="x" title="Ascunde">✕</button></div><div class="wb">…</div>';
      c.querySelector('b').textContent=M[id].titlu;c.querySelector('.x').onclick=()=>{act=act.filter(x=>x!==id);save();desen();meniu();};g.append(c);
      Promise.resolve().then(()=>M[id].render(c.querySelector('.wb'),ctx)).catch(e=>{c.querySelector('.wb').textContent='Eroare: '+e.message;});});
    mutabil([g],{onEnd:()=>{act=[...g.children].filter(x=>x.dataset.mid).map(x=>x.dataset.mid);save();meniu();}});}
  $('ad').onclick=()=>{$('mn').hidden=!$('mn').hidden;};meniu();desen();}
