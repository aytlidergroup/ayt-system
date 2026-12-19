import{list}from'../js/api.js';
import{sizeOf}from'../js/cod_bare.js';
import{gaseste}from'../js/cautare.js';
export async function render(el){
  const[P,S,SC]=(await Promise.all(['Produse','DimensiuniDoner','Scanari'].map(list))).map(x=>x.rows);
  el.innerHTML='<h2>Stoc</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare (cod sau nume)<input id="f" placeholder="Scrieți orice parte…"></label><label>Tip<select id="tp"><option value="">Toate</option><option>doner</option><option>cutie</option><option>kg</option></select></label><label class="chk"><span>Doar cu mișcări</span><input type="checkbox" id="mv"></label><span class="mut" id="n"></span><button class="btn" id="rl">↻</button></div><div class="sc mt"><table class="tb" id="t"></table></div></div>';
  const $=i=>el.querySelector('#'+i),g={};
  const add=(p,sz)=>{const k=(+p.cod)+'|'+sz;return g[k]=g[k]||{cod:p.cod,o:+p.ordine||1e9,n:p.denumire,tip:String(p.tip),sz,ib:0,ob:0,ik:0,ok:0};};
  P.forEach(p=>{if(String(p.tip)==='doner')S.forEach(s=>add(p,String(s.dimensiune)));else add(p,'');});
  SC.filter(s=>s.tip==='intrare'||s.tip==='iesire').forEach(s=>{const p=P.find(x=>+x.cod===+s.produs);if(!p)return;
    const r=add(p,String(p.tip)==='doner'?String(sizeOf(+s.kg,S)??''):'');if(s.tip==='intrare'){r.ib++;r.ik+=+s.kg;}else{r.ob++;r.ok+=+s.kg;}});
  const all=Object.values(g).sort((a,b)=>a.o-b.o||(+a.cod)-(+b.cod)||(+a.sz)-(+b.sz));
  function draw(){const L=gaseste(all.filter(r=>(!$('tp').value||r.tip===$('tp').value)&&(!$('mv').checked||r.ib||r.ob)),$('f').value,r=>r.cod+' '+r.n);
    $('n').textContent=L.length+' rânduri';const t=$('t');
    t.innerHTML='<thead><tr><th>Cod</th><th>Produs</th><th>Dim.</th><th class="r" data-s>Intrare</th><th class="r" data-s>Ieșire</th><th class="r" data-s>Stoc buc</th><th class="r" data-s>Stoc kg</th></tr></thead><tbody></tbody>';
    if(!L.length)t.tBodies[0].innerHTML='<tr><td colspan="7" class="mut">Niciun rezultat.</td></tr>';
    L.forEach((r,ix)=>{const tr=document.createElement('tr'),sb=r.ib-r.ob,sk=+(r.ik-r.ok).toFixed(2);if(ix>0&&L[ix-1].cod!==r.cod)tr.className='gsep';tr.innerHTML='<td></td><td></td><td></td><td class="r"></td><td class="r"></td><td class="r"><b></b></td><td class="r"></td>';const c=tr.children;
      c[0].textContent=r.cod;c[1].textContent=r.n;c[2].textContent=r.sz?r.sz+' kg':'';c[3].textContent=r.ib;c[4].textContent=r.ob;c[5].firstChild.textContent=sb;c[6].textContent=sk;if(sb<0)c[5].className=c[6].className='r err';t.tBodies[0].append(tr);});}
  ['f','tp','mv'].forEach(i=>$(i).oninput=draw);$('tp').onchange=draw;$('mv').onchange=draw;$('rl').onclick=()=>render(el);draw();}
