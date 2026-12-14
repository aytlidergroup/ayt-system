import{list,save,saveMany,del}from'../../js/api.js';
import{combo}from'../../js/cautare.js';
import{eticheta}from'../../js/utile.js';
import{recalcSemi,depinde}from'../../js/costuri.js';
const SEMI='Semiprocesat';
export async function render(el){
  let M,RS;try{[M,RS]=(await Promise.all(['MateriiPrime','ReteteSemi'].map(list))).map(x=>x.rows);}catch(e){el.innerHTML='<h2>Semiprocesate</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Semiprocesate</h2><div class="glass pnl"><p class="mut">Un semiprocesat este un produs intermediar (de ex. un amestec sau „felii cu sos”) cu rețetă proprie; poate conține materii prime și alte semiprocesate (pe mai multe niveluri). Prețul lui pe kg se calculează automat și apare în Materii prime (categoria „Semiprocesat”), de unde îl puteți adăuga în Rețete.</p><div class="bar"><label class="gr">Semiprocesat<div id="sp"></div></label><button class="btn p" id="nou">+ Semiprocesat nou</button></div><div id="nw" class="mt" hidden></div></div><div id="bx" class="glass pnl mt" hidden><div class="bar"><label class="gr">Denumire<input id="dn"></label><label>Mărime șarjă (kg)<input id="sj" type="number" step="any" min="0" placeholder="opțional" style="width:140px"></label><label>Preț calculat<b id="pz" style="height:38px;display:flex;align-items:center"></b></label></div><div class="bar mt"><label class="gr">Materie primă<div id="mp"></div></label><label>Procent %<input id="pc" type="number" step="any" min="0" style="width:110px"></label><button class="btn p" id="ad">Adaugă</button></div><div class="err" id="e"></div><div class="sc mt"><table class="tb ed" id="t"></table></div><div id="sm" class="mt"></div></div>';
  const $=i=>el.querySelector('#'+i),semis=()=>M.filter(x=>String(x.categorie)===SEMI),ing=()=>M.filter(x=>x!==cur&&(String(x.categorie)!==SEMI||(cur&&!depinde(x.cod,cur.cod,RS)))),mp=c=>M.find(x=>+x.cod===+c)||{};let cur=null,m=null;
  const rc=()=>RS.filter(r=>+r.semi===+cur.cod);
  async function sync(){try{await recalcSemi(M,RS,saveMany);}catch(e){$('e').textContent=e.message;}draw();}
  function draw(){const t=$('t'),l=rc();$('pz').textContent=(+(+cur.pret_kg||0).toFixed(3))+' lei / kg';
    t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Materie primă</th><th>Categorie</th><th class="r">Preț / kg</th><th>Procent %</th><th class="r">Cost (lei)</th><th class="n"></th></tr></thead><tbody></tbody>';
    if(!l.length)t.tBodies[0].innerHTML='<tr><td colspan="8" class="mut">Nicio materie primă. Adăugați mai sus.</td></tr>';
    l.forEach((r,i)=>{const x=mp(r.materie),tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td></td><td></td><td class="r"></td><td><input type="number" step="any" min="0" style="width:90px"></td><td class="r"></td><td class="n"><button class="x" title="Șterge">✕</button></td>';const c=tr.children;
      c[0].textContent=i+1;c[1].textContent=r.materie;c[2].textContent=x.denumire||'(necunoscută)';c[3].textContent=x.categorie||'';c[4].textContent=x.pret_kg??'';c[5].firstChild.value=r.procent;c[6].textContent=+((+r.procent||0)/100*(+x.pret_kg||0)).toFixed(3);
      c[5].firstChild.onchange=async e=>{const v=+e.target.value;if(!(v>0)){e.target.value=r.procent;return;}r.procent=v;try{await save('ReteteSemi',r);await sync();}catch(x2){$('e').textContent=x2.message;}};
      c[7].firstChild.onclick=async()=>{try{await del('ReteteSemi',r.id);RS.splice(RS.indexOf(r),1);await sync();}catch(x2){$('e').textContent=x2.message;}};t.tBodies[0].append(tr);});
    const s=l.reduce((a,r)=>a+(+r.procent||0),0);const sm=$('sm');sm.className='mut mt';
    sm.textContent=l.length?'Total procente: '+(+s.toFixed(2))+'%. Prețul pe 1 kg de semiprocesat = cost amestec ÷ cantitatea amestecului. Se salvează automat în Materii prime.':'';}
  const sp=combo($('sp'),{items:semis(),text:eticheta,placeholder:'Căutați semiprocesatul…',onPick:x=>{cur=x;$('bx').hidden=!x;if(x){mc.setItems(ing());m=null;$('dn').value=x.denumire;$('sj').value=x.sarja??'';$('e').textContent='';draw();}}});
  const mc=combo($('mp'),{items:[],text:x=>eticheta(x)+(String(x.categorie)===SEMI?' · semiprocesat':''),placeholder:'Căutați materia primă (cod sau nume)…',onPick:x=>m=x});
  $('dn').onchange=async()=>{if(!cur||!$('dn').value.trim())return;cur.denumire=$('dn').value.trim();try{await save('MateriiPrime',cur);sp.setItems(semis());sp.set(cur);}catch(e){$('e').textContent=e.message;}};
  $('sj').onchange=async()=>{if(!cur)return;cur.sarja=$('sj').value;try{await save('MateriiPrime',cur);}catch(e){$('e').textContent=e.message;}};
  $('nou').onclick=()=>{const w=$('nw');w.hidden=false;w.innerHTML='<div class="bar"><label class="gr">Denumire nouă<input id="nn" placeholder="ex. Amestec condimente X"></label><button class="btn p" id="cr">Creează</button></div><div class="err" id="ne"></div>';
    $('cr').onclick=async()=>{const n=$('nn').value.trim();if(!n){$('ne').textContent='Introduceți denumirea.';return;}const mx=M.reduce((a,x)=>Math.max(a,+x.cod||0),0),row={cod:mx+1,denumire:n,categorie:SEMI,pret_kg:0};
      try{await save('MateriiPrime',row);M.push(row);w.hidden=true;sp.setItems(semis());sp.set(row);}catch(e){$('ne').textContent=e.message;}};};
  $('ad').onclick=async()=>{$('e').textContent='';const q=+$('pc').value;if(!cur||!m||!(q>0)){$('e').textContent='Alegeți materia primă și procentul.';return;}
    const id=cur.cod+'|'+m.cod,ex=RS.find(r=>String(r.id)===id),row=ex||{id,semi:cur.cod,materie:m.cod,procent:0};row.procent=q;
    try{await save('ReteteSemi',row);if(!ex)RS.push(row);$('pc').value='';mc.clear();m=null;await sync();}catch(e){$('e').textContent=e.message;}};}
