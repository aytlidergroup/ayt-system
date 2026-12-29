import{nd,today}from'../utile.js';
import{add,luni}from'../saptamani.js';
import{ZILE,sintezaFurnizor,txtUm}from'../furnizori.js';
export const titlu='Comenzi furnizori (materii prime)';
export async function render(el,{load}){
  const[CF,FU,AR,R,RL,IA,IL]=await Promise.all(['ComenziFurnizori','Furnizori','Articole','Receptii','ReceptiiLinii','IntrariAnimale','IntrariAnimaleLinii'].map(s=>load(s)));
  el.innerHTML='<div class="bar"><label>Săptămâna<select><option value="0">Aceasta</option><option value="1">Următoarea</option><option value="-1">Trecută</option></select></label></div><div class="sc mt"><table class="tb"></table></div>';
  const sel=el.querySelector('select'),t=el.querySelector('table'),f2=v=>+(+v).toFixed(2),M={};AR.forEach(a=>M[a.id]=a);
  function draw(){const off=+sel.value,a=add(luni(today()),7*off),b=add(a,6),Rr=CF.filter(r=>nd(r.saptamana)===a&&String(r.furnizor_id)!==''),ids=[...new Set(Rr.map(r=>String(r.furnizor_id)))],zi=(new Date(today()+'T12:00:00').getDay()+6)%7;
    const names=ids.map(i=>FU.find(f=>String(f.id)===i)).filter(Boolean).sort((x,y)=>String(x.nume).localeCompare(String(y.nume)));
    t.innerHTML='<thead><tr><th>Furnizor / produs</th><th>UM</th><th class="r">Comandat (săpt.)</th>'+(off===0?'<th class="r">Azi</th>':'')+'<th class="r">Primit</th><th class="r">Rămas</th><th>Observații</th></tr></thead><tbody></tbody>';
    const cols=off===0?7:6;if(!names.length)t.tBodies[0].innerHTML='<tr><td colspan="'+cols+'" class="mut">Nicio comandă în săptămâna aleasă.</td></tr>';
    names.forEach(F=>{const s=sintezaFurnizor({F,R,RL,IA,IL,a,b,rows:Rr.filter(r=>String(r.furnizor_id)===String(F.id))}),hr=document.createElement('tr');hr.className='par';
      const td=document.createElement('td');td.colSpan=cols;td.style.fontWeight='700';td.textContent=F.nume+' — comandat '+txtUm(s.ordKg,s.ordBuc)+' · primit '+txtUm(s.primKg,s.primBuc)+' · rămas '+txtUm(s.ramKg,s.ramBuc)+(s.et.length?' · '+s.et.join(', '):' · nimic primit încă');hr.append(td);t.tBodies[0].append(hr);
      s.produse.sort((x,y)=>String((M[x.r.articol_id]||{}).denumire).localeCompare(String((M[y.r.articol_id]||{}).denumire))).forEach(o=>{const ar=M[o.r.articol_id]||{},tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td class="r"></td>'+(off===0?'<td class="r"></td>':'')+'<td class="r"></td><td class="r"></td><td></td>';const c=tr.children;let i=0;
        c[i++].textContent=ar.cod?ar.cod+' · '+ar.denumire:(o.r.produs||'?');c[i++].textContent=o.um;c[i++].textContent=f2(o.ord);if(off===0)c[i++].textContent=+o.r[ZILE[zi]]>0?f2(o.r[ZILE[zi]]):'';
        c[i++].textContent=o.potrivit?f2(o.v):'—';c[i].className='r'+(o.ram===0&&o.ord>0?' ok':'');c[i++].textContent=f2(o.ram);c[i].textContent=o.r.observatii||'';t.tBodies[0].append(tr);});});}
  sel.onchange=draw;draw();}
