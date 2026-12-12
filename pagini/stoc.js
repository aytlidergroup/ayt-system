import{list}from'../js/api.js';
import{sizeOf}from'../js/cod_bare.js';
import{gaseste}from'../js/cautare.js';
export async function render(el){
  const[P,S,SC]=(await Promise.all(['Produse','DimensiuniDoner','Scanari'].map(list))).map(x=>x.rows);
  el.innerHTML='<h2>Stoc</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare produs<input id="f" placeholder="Scrieți orice parte din nume…"></label><span class="mut" id="n"></span><button class="btn" id="rl">↻ Reîncarcă</button></div><div class="sc mt"><table class="tb" id="t"></table></div></div>';
  const $=i=>el.querySelector('#'+i),g={};
  SC.filter(s=>s.tip==='intrare'||s.tip==='iesire').forEach(s=>{const p=P.find(x=>+x.cod===+s.produs)||{},sz=String(p.tip)==='doner'?sizeOf(+s.kg,S):'',k=s.produs+'|'+sz,r=g[k]=g[k]||{n:p.denumire||s.produs,sz,ib:0,ob:0,ik:0,ok:0};
    if(s.tip==='intrare'){r.ib++;r.ik+=+s.kg;}else{r.ob++;r.ok+=+s.kg;}});
  const all=Object.values(g).sort((a,b)=>String(a.n).localeCompare(String(b.n))||a.sz-b.sz);
  function draw(){const L=gaseste(all,$('f').value,r=>r.n);$('n').textContent=L.length+' / '+all.length+' produse';const t=$('t');
    t.innerHTML='<thead><tr><th>Produs</th><th>Dim.</th><th class="r">Intrare buc</th><th class="r">Ieșire buc</th><th class="r">Stoc buc</th><th class="r">Stoc kg</th></tr></thead><tbody></tbody>';
    if(!all.length)t.tBodies[0].innerHTML='<tr><td colspan="6" class="mut">Nu există mișcări încă.</td></tr>';
    L.forEach(r=>{const tr=document.createElement('tr'),sb=r.ib-r.ob,sk=+(r.ik-r.ok).toFixed(2);tr.innerHTML='<td></td><td></td><td class="r"></td><td class="r"></td><td class="r"><b></b></td><td class="r"></td>';const c=tr.children;
      c[0].textContent=r.n;c[1].textContent=r.sz?r.sz+' kg':'';c[2].textContent=r.ib;c[3].textContent=r.ob;c[4].firstChild.textContent=sb;c[5].textContent=sk;
      if(sb<0){c[4].className=c[5].className='r err';}t.tBodies[0].append(tr);});}
  $('f').oninput=draw;$('rl').onclick=()=>render(el);draw();}
