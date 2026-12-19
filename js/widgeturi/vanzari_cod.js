import{nd,today,ordP}from'../utile.js';
import{add,luni}from'../saptamani.js';
export const titlu='Vânzări și producție pe cod (kg)';
export async function render(el,{load}){
  const[P,SC]=await Promise.all([load('Produse'),load('Scanari')]);
  el.innerHTML='<div class="bar"><label>Perioadă<select><option value="s">Săptămâna aceasta</option><option value="p">Săptămâna trecută</option><option value="l">Luna aceasta</option><option value="z">Azi</option></select></label></div><div class="sc mt"><table class="tb"></table></div>';
  const sel=el.querySelector('select'),t=el.querySelector('table');
  const rng=()=>{const z=today(),m=luni(z),v=sel.value;if(v==='z')return[z,z];if(v==='s')return[m,add(m,6)];if(v==='p')return[add(m,-7),add(m,-1)];const y=+z.slice(0,4),mo=+z.slice(5,7);return[z.slice(0,8)+'01',z.slice(0,8)+String(new Date(y,mo,0).getDate()).padStart(2,'0')];};
  function draw(){const[a,b]=rng(),g={};
    SC.forEach(s=>{if(s.tip!=='iesire'&&s.tip!=='intrare')return;const d=nd(s.data);if(d<a||d>b)return;const x=g[+s.produs]=g[+s.produs]||{v:0,p:0};if(s.tip==='iesire')x.v+=+s.kg;else x.p+=+s.kg;});
    t.innerHTML='<thead><tr><th>Cod</th><th>Produs</th><th class="r" data-s>Vândut (kg)</th><th class="r" data-s>Produs (kg)</th></tr></thead><tbody></tbody>';
    const L=P.filter(p=>g[+p.cod]).sort(ordP);if(!L.length)t.tBodies[0].innerHTML='<tr><td colspan="4" class="mut">Nicio mișcare în perioada aleasă.</td></tr>';
    L.forEach(p=>{const x=g[+p.cod],tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td class="r"></td><td class="r"></td>';const c=tr.children;c[0].textContent=p.cod;c[1].textContent=p.denumire;c[2].textContent=x.v?+x.v.toFixed(1):'';c[3].textContent=x.p?+x.p.toFixed(1):'';t.tBodies[0].append(tr);});}
  sel.onchange=draw;draw();}
