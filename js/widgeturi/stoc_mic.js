import{sizeOf}from'../cod_bare.js';
import{nd}from'../utile.js';
export const titlu='Doner cu stoc sub vânzările din 7 zile';
export async function render(el,{load}){
  const[P,S,SC]=await Promise.all([load('Produse'),load('DimensiuniDoner'),load('Scanari')]);
  const d=new Date(Date.now()-7*864e5),d7=new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10),g={};
  SC.forEach(s=>{const p=P.find(x=>+x.cod===+s.produs);if(!p||String(p.tip)!=='doner'||(s.tip!=='intrare'&&s.tip!=='iesire'))return;
    const sz=sizeOf(+s.kg,S),k=(+p.cod)+'|'+sz,r=g[k]=g[k]||{cod:p.cod,n:p.denumire,sz,st:0,v:0};
    if(s.tip==='intrare')r.st++;else{r.st--;if(nd(s.data)>=d7)r.v++;}});
  const L=Object.values(g).filter(r=>r.v>0&&r.st<r.v).sort((a,b)=>(b.v-b.st)-(a.v-a.st));
  if(!L.length){el.innerHTML='<p class="mut">Totul este în regulă ✓ — niciun döner sub vânzările săptămânii.</p>';return;}
  el.innerHTML='<div class="sc"><table class="tb"><thead><tr><th>Cod</th><th>Produs</th><th>Dim.</th><th class="r">Stoc</th><th class="r">Vândut 7 zile</th><th class="r">Lipsă</th></tr></thead><tbody></tbody></table></div>';
  const b=el.querySelector('tbody');
  L.forEach(r=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td></td><td class="r"></td><td class="r"></td><td class="r err"><b></b></td>';const c=tr.children;
    c[0].textContent=r.cod;c[1].textContent=r.n;c[2].textContent=r.sz?r.sz+' kg':'';c[3].textContent=r.st;c[4].textContent=r.v;c[5].firstChild.textContent=r.v-r.st;b.append(tr);});}
