import{list,save,del}from'../../js/api.js';
import{combo}from'../../js/cautare.js';
import{eticheta}from'../../js/utile.js';
export async function render(el){
  let P,M,R;try{[P,M,R]=(await Promise.all(['Produse','MateriiPrime','Retete'].map(list))).map(x=>x.rows);}catch(e){el.innerHTML='<h2>Rețete</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message;return;}
  el.innerHTML='<h2>Rețete</h2><div class="glass pnl"><label class="mut">Produs<div id="pp"></div></label></div><div id="bx" class="glass pnl mt" hidden><div class="bar"><b class="gr" id="pn"></b></div><div class="bar mt"><label class="gr">Materie primă<div id="mp"></div></label><label>Procent %<input id="pc" type="number" step="any" min="0" style="width:110px"></label><button class="btn p" id="ad">Adaugă</button></div><div class="err" id="e"></div><div class="sc mt"><table class="tb ed" id="t"></table></div><div id="sm" class="mt"></div></div>';
  const $=i=>el.querySelector('#'+i),mp=c=>M.find(x=>+x.cod===+c)||{};let p=null,m=null;
  const rc=()=>R.filter(r=>+r.produs===+p.cod);
  function draw(){const t=$('t'),l=rc();t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Materie primă</th><th class="r">Preț / kg</th><th>Procent %</th><th class="r">Cost (lei)</th><th class="n"></th></tr></thead><tbody></tbody>';
    if(!l.length)t.tBodies[0].innerHTML='<tr><td colspan="7" class="mut">Nicio materie primă. Adăugați mai sus.</td></tr>';
    l.forEach((r,i)=>{const x=mp(r.materie),tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td></td><td class="r"></td><td><input type="number" step="any" min="0" style="width:90px"></td><td class="r"></td><td class="n"><button class="x" title="Șterge">✕</button></td>';const c=tr.children;
      c[0].textContent=i+1;c[1].textContent=r.materie;c[2].textContent=(x.denumire||'(necunoscută)')+(String(x.categorie)==='Semiprocesat'?' (semiprocesat)':'');c[3].textContent=x.pret_kg??'';c[4].firstChild.value=r.procent;c[5].textContent=+((+r.procent||0)/100*(+x.pret_kg||0)).toFixed(3);
      c[4].firstChild.onchange=async e=>{const v=+e.target.value;if(!(v>0)){e.target.value=r.procent;return;}r.procent=v;try{await save('Retete',r);draw();}catch(x2){$('e').textContent=x2.message;}};
      c[6].firstChild.onclick=async()=>{try{await del('Retete',r.id);R.splice(R.indexOf(r),1);draw();}catch(x2){$('e').textContent=x2.message;}};t.tBodies[0].append(tr);});
    const s=l.reduce((a,r)=>a+(+r.procent||0),0),C=l.reduce((a,r)=>a+(+r.procent||0)/100*(+mp(r.materie).pret_kg||0),0),fp=l.filter(r=>!+mp(r.materie).pret_kg).map(r=>mp(r.materie).denumire||r.materie),sm=$('sm');
    if(!l.length){sm.innerHTML='';return;}
    sm.innerHTML='<table class="tb"><tbody><tr><td>Total procente (cantitatea amestecului)</td><td class="r"><b></b></td></tr><tr><td>Cost amestec (pentru '+'100% bază)</td><td class="r"></td></tr><tr><td><b>Cost pentru 1 kg produs finit</b></td><td class="r"><b class="pf"></b></td></tr></tbody></table><p class="mut"></p>';
    const q=sm.querySelectorAll('td.r');q[0].firstChild.textContent=(+s.toFixed(2))+' % ('+(+(s/100).toFixed(3))+' kg)';q[1].textContent=(+C.toFixed(3))+' lei';sm.querySelector('.pf').textContent=s>0?(+(C/(s/100)).toFixed(3))+' lei / kg':'—';
    sm.querySelector('p').textContent=(Math.abs(s-100)>0.001?'Totalul nu este 100%: prețul se raportează la 1 kg de produs finit (cost amestec ÷ cantitatea amestecului). ':'')+(fp.length?'Preț lipsă la: '+fp.join(', ')+'.':'');}
  const mc=combo($('mp'),{items:M,text:x=>eticheta(x)+(String(x.categorie)==='Semiprocesat'?' · semiprocesat':''),placeholder:'Căutați materia primă (cod sau nume)…',onPick:x=>m=x});
  combo($('pp'),{items:P,text:eticheta,placeholder:'Căutați produsul (cod sau nume)…',onPick:x=>{p=x;$('bx').hidden=!x;if(x){$('pn').textContent=x.cod+' · '+x.denumire;$('e').textContent='';draw();}}});
  $('ad').onclick=async()=>{$('e').textContent='';const q=+$('pc').value;if(!m||!(q>0)){$('e').textContent='Alegeți materia primă și procentul.';return;}
    const id=p.cod+'|'+m.cod,ex=R.find(r=>String(r.id)===id),row=ex||{id,produs:p.cod,materie:m.cod,procent:0};row.procent=q;
    try{await save('Retete',row);if(!ex)R.push(row);$('pc').value='';mc.clear();m=null;draw();}catch(e){$('e').textContent=e.message;}};}
