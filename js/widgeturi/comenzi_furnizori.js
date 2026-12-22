import{nd,today}from'../utile.js';
import{add,luni}from'../saptamani.js';
import{ZILE,primit}from'../furnizori.js';
export const titlu='Comenzi furnizori (materii prime)';
export async function render(el,{load}){
  const[CF,FU,H,L]=await Promise.all(['ComenziFurnizori','Furnizori','FacturiIntrate','FacturiLinii'].map(s=>load(s)));
  el.innerHTML='<div class="bar"><label>Săptămâna<select><option value="0">Aceasta</option><option value="1">Următoarea</option><option value="-1">Trecută</option></select></label></div><div class="sc mt"><table class="tb" id="t1"></table></div><b style="display:block;margin-top:12px">Livrări așteptate azi</b><div class="sc mt"><table class="tb" id="t2"></table></div>';
  const sel=el.querySelector('select'),t1=el.querySelector('#t1'),t2=el.querySelector('#t2');
  const tot=r=>ZILE.reduce((a,z)=>a+(+r[z]||0),0);
  function draw(){const a=add(luni(today()),7*(+sel.value)),b=add(a,6),R=CF.filter(r=>nd(r.saptamana)===a),names=[...new Set(R.map(r=>r.furnizor))].sort();
    t1.innerHTML='<thead><tr><th>Furnizor</th><th class="r" data-s>Comandat (kg)</th><th class="r" data-s>Primit (kg)</th><th class="r" data-s>Rămas (kg)</th><th>Facturi primite</th><th>Stare</th></tr></thead><tbody></tbody>';
    if(!names.length)t1.tBodies[0].innerHTML='<tr><td colspan="6" class="mut">Nicio comandă în săptămâna aleasă.</td></tr>';
    names.forEach(nume=>{const F=FU.find(x=>x.nume===nume)||null,ord=R.filter(r=>r.furnizor===nume).reduce((s,r)=>s+tot(r),0),pr=primit({F,nume,H,L,a,b}),ram=Math.max(0,ord-pr.kg),tr=document.createElement('tr');
      tr.innerHTML='<td></td><td class="r"></td><td class="r"></td><td class="r"></td><td></td><td></td>';const c=tr.children;c[0].textContent=nume;c[1].textContent=+ord.toFixed(2);c[2].textContent=+pr.kg.toFixed(2);c[3].textContent=+ram.toFixed(2);
      c[4].textContent=pr.hs.map(h=>(h.nr_factura||'?')+' ('+nd(h.data_factura)+')').join(', ')||'—';
      c[5].innerHTML='<span class="tag'+(ord>0&&ram===0?' ok':'')+'">'+(ord>0&&ram===0?'Complet':pr.kg>0?'În curs':'Neprimit')+'</span>';t1.tBodies[0].append(tr);});
    const zi=(new Date(today()+'T12:00:00').getDay()+6)%7,az=CF.filter(r=>nd(r.saptamana)===luni(today())&&+r[ZILE[zi]]>0);
    t2.innerHTML='<thead><tr><th>Furnizor</th><th>Produs</th><th class="r" data-s>Kg azi</th><th>Observații</th></tr></thead><tbody></tbody>';
    if(!az.length)t2.tBodies[0].innerHTML='<tr><td colspan="4" class="mut">Nicio livrare programată azi.</td></tr>';
    az.sort((x,y)=>String(x.furnizor).localeCompare(String(y.furnizor))).forEach(r=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td class="r"></td><td></td>';const c=tr.children;c[0].textContent=r.furnizor;c[1].textContent=(r.cod_materie?r.cod_materie+' · ':'')+r.produs;c[2].textContent=+(+r[ZILE[zi]]).toFixed(2);c[3].textContent=r.observatii||'';t2.tBodies[0].append(tr);});}
  sel.onchange=draw;draw();}
