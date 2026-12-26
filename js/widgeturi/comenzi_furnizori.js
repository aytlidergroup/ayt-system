import{nd,today}from'../utile.js';
import{add,luni}from'../saptamani.js';
import{ZILE,sintezaFurnizor,txtUm}from'../furnizori.js';
export const titlu='Comenzi furnizori (materii prime)';
export async function render(el,{load}){
  const[CF,FU,H,L,IA,IL,TA]=await Promise.all(['ComenziFurnizori','Furnizori','FacturiIntrate','FacturiLinii','IntrariAnimale','IntrariAnimaleLinii','TipuriAnimale'].map(s=>load(s)));
  el.innerHTML='<div class="bar"><label>Săptămâna<select><option value="0">Aceasta</option><option value="1">Următoarea</option><option value="-1">Trecută</option></select></label></div><div class="sc mt"><table class="tb"></table></div>';
  const sel=el.querySelector('select'),t=el.querySelector('table'),f2=v=>+(+v).toFixed(2);
  function draw(){const off=+sel.value,a=add(luni(today()),7*off),b=add(a,6),R=CF.filter(r=>nd(r.saptamana)===a),names=[...new Set(R.map(r=>r.furnizor))].sort(),zi=(new Date(today()+'T12:00:00').getDay()+6)%7;
    t.innerHTML='<thead><tr><th>Furnizor / produs</th><th>UM</th><th class="r">Comandat (săpt.)</th>'+(off===0?'<th class="r">Azi</th>':'')+'<th class="r">Primit</th><th class="r">Rămas</th><th>Observații</th></tr></thead><tbody></tbody>';
    const cols=off===0?7:6;if(!names.length)t.tBodies[0].innerHTML='<tr><td colspan="'+cols+'" class="mut">Nicio comandă în săptămâna aleasă.</td></tr>';
    names.forEach(nume=>{const F=FU.find(x=>x.nume===nume)||null,s=sintezaFurnizor({F,nume,H,L,IA,IL,TA,a,b,rows:R.filter(r=>r.furnizor===nume)}),hr=document.createElement('tr');hr.className='par';
      const td=document.createElement('td');td.colSpan=cols;td.style.fontWeight='700';td.textContent=nume+' — comandat '+txtUm(s.ordKg,s.ordBuc)+' · primit '+txtUm(s.primKg,s.primBuc)+' · rămas '+txtUm(s.ramKg,s.ramBuc)+(s.et.length?(F&&/^(true|da|1|x|yes)$/i.test(String(F.carcas))?' · intrări: ':' · facturi: ')+s.et.join(', '):' · nimic primit încă');hr.append(td);t.tBodies[0].append(hr);
      s.produse.sort((x,y)=>String(x.r.produs).localeCompare(String(y.r.produs))).forEach(o=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td class="r"></td>'+(off===0?'<td class="r"></td>':'')+'<td class="r"></td><td class="r"></td><td></td>';const c=tr.children;let i=0;
        c[i++].textContent=(o.r.cod_materie?o.r.cod_materie+' · ':'')+o.r.produs;c[i++].textContent=o.um;c[i++].textContent=f2(o.ord);if(off===0)c[i++].textContent=+o.r[ZILE[zi]]>0?f2(o.r[ZILE[zi]]):'';
        c[i++].textContent=o.potrivit?f2(o.v):'—';c[i].className='r'+(o.ram===0&&o.ord>0?' ok':'');c[i++].textContent=f2(o.ram);c[i].textContent=[o.r.observatii,o.nota].filter(Boolean).join(' · ');tr.title=o.potrivit?'':'Nicio linie de factură potrivită după nume';t.tBodies[0].append(tr);});
      if(s.nepot.length){const nr=document.createElement('tr');const x=document.createElement('td');x.colSpan=cols;x.className='mut';x.textContent='⚠ Pe factură, fără produs corespunzător în comandă: '+s.nepot.map(l=>l.produs+' ('+(+l.cant||0)+' '+(l.um||'')+')').join('; ');nr.append(x);t.tBodies[0].append(nr);}});}
  sel.onchange=draw;draw();}
