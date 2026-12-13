import{list,save,saveMany,del}from'../js/api.js';
import{nd,eticheta}from'../js/utile.js';
import{combo}from'../js/cautare.js';
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const adaug=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d);};
const luni=s=>{const d=new Date((s||iso(new Date()))+'T12:00:00');d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d);};
const tp=p=>String(p.tip),un=p=>tp(p)==='doner'?'buc':tp(p)==='kg'?'kg':'cutii';
const kgOf=(l,p)=>tp(p)==='doner'?+l.cantitate*+l.dimensiune:tp(p)==='cutie'?+l.cantitate*(+p.kg_unitate||0):+l.cantitate;
export async function render(el,u){
  let P,S,R,M,PL,O;
  try{[P,S,R,M,PL,O]=(await Promise.all(['Produse','DimensiuniDoner','Retete','MateriiPrime','Plan','Comenzi'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Plan</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Plan</h2><div class="glass pnl"><div class="bar"><label>Săptămâna planului (luni)<input type="date" id="w"></label><span class="mut gr" id="wr"></span><label>Comenzi din săptămâna<input type="date" id="sw"></label><button class="btn" id="im">Încarcă din comenzi</button></div><div class="bar mt"><label class="gr">Produs<div id="cp"></div></label><label id="szl">Dim. (kg)<select id="sz"></select></label><label>Cantitate<input id="q" type="number" inputmode="decimal" min="0" step="any" style="width:110px"></label><button class="btn p" id="add">Adaugă</button></div><div class="err" id="e"></div></div><div class="glass pnl mt"><b>Plan de producție</b><div class="sc mt"><table class="tb ed" id="t"></table></div></div><div class="glass pnl mt"><b>Materii prime necesare</b><div class="sc mt"><table class="tb" id="m"></table></div><p class="mut" id="w2"></p></div>';
  const $=i=>el.querySelector('#'+i);let pr=null;
  $('w').value=adaug(luni(),7);$('sw').value=luni();$('sz').innerHTML=S.map(x=>'<option>'+x.dimensiune+'</option>').join('');
  const wk=()=>luni($('w').value),L=()=>PL.filter(x=>nd(x.saptamana)===wk()&&+x.cantitate>0);
  const typ=()=>{$('szl').style.display=pr&&tp(pr)==='doner'?'':'none';$('q').placeholder=pr?un(pr):'';};
  combo($('cp'),{items:P,text:eticheta,placeholder:'Căutați produsul (cod sau nume)…',onPick:x=>{pr=x;typ();}});
  async function setQ(l,q){if(q>0){l.cantitate=q;await save('Plan',l);}else{await del('Plan',l.id);PL.splice(PL.indexOf(l),1);}}
  function draw(){$('wr').textContent=wk()+' → '+adaug(wk(),6);
    const rows=L().map(l=>({l,p:P.find(x=>+x.cod===+l.produs)||{}})).sort((a,b)=>String(a.l.produs).localeCompare(String(b.l.produs),undefined,{numeric:true})||(+a.l.dimensiune)-(+b.l.dimensiune));
    const t=$('t');t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Produs</th><th>Dim.</th><th>Cant.</th><th>Unit.</th><th class="r">Kg</th><th class="n"></th></tr></thead><tbody></tbody>';let tot=0;
    if(!rows.length)t.tBodies[0].innerHTML='<tr><td colspan="8" class="mut">Nicio linie în plan. Adăugați produse sau încărcați din comenzi.</td></tr>';
    rows.forEach(({l,p},i)=>{const kg=kgOf(l,p),tr=document.createElement('tr');tot+=kg;
      tr.innerHTML='<td class="n"></td><td></td><td></td><td></td><td><input type="number" min="0" step="any" style="width:90px"></td><td></td><td class="r"></td><td class="n"><button class="x" title="Șterge">✕</button></td>';const c=tr.children;
      c[0].textContent=i+1;c[1].textContent=l.produs;c[2].textContent=p.denumire||'';c[3].textContent=l.dimensiune?l.dimensiune+' kg':'';c[4].firstChild.value=l.cantitate;c[5].textContent=un(p);c[6].textContent=+kg.toFixed(1);
      c[4].firstChild.onchange=async e=>{try{await setQ(l,+e.target.value);draw();}catch(x){alert(x.message);}};
      c[7].firstChild.onclick=async()=>{if(!confirm('Ștergeți linia?'))return;try{await setQ(l,0);draw();}catch(x){alert(x.message);}};t.tBodies[0].append(tr);});
    if(rows.length){const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td><b>TOTAL</b></td><td></td><td></td><td></td><td class="r"><b></b></td><td class="n"></td>';tr.children[6].firstChild.textContent=+tot.toFixed(1);t.tBodies[0].append(tr);}
    mat(rows);}
  function mat(rows){const m={},fr=new Set(),nk=new Set();
    rows.forEach(({l,p})=>{const kg=kgOf(l,p),rc=R.filter(r=>+r.produs===+l.produs);if(tp(p)==='cutie'&&!+p.kg_unitate)nk.add(p.denumire);
      if(!rc.length){fr.add(l.produs+' '+(p.denumire||''));return;}rc.forEach(r=>{m[+r.materie]=(m[+r.materie]||0)+kg*(+r.procent||0)/100;});});
    const t=$('m');t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Materie primă</th><th class="r">Necesar (kg)</th><th class="r">Cost (lei)</th></tr></thead><tbody></tbody>';
    const E=Object.entries(m).sort((a,b)=>b[1]-a[1]);let ct=0;if(!E.length)t.tBodies[0].innerHTML='<tr><td colspan="5" class="mut">Nu există rețete pentru produsele din plan.</td></tr>';
    E.forEach(([k,v],i)=>{const mp=M.find(x=>+x.cod===+k)||{},cost=v*(+mp.pret_kg||0),tr=document.createElement('tr');ct+=cost;tr.innerHTML='<td class="n"></td><td></td><td></td><td class="r"></td><td class="r"></td>';const c=tr.children;
      c[0].textContent=i+1;c[1].textContent=k;c[2].textContent=mp.denumire||'(necunoscută)';c[3].textContent=+v.toFixed(1);c[4].textContent=+cost.toFixed(2);t.tBodies[0].append(tr);});
    if(E.length){const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td><b>TOTAL</b></td><td></td><td class="r"><b></b></td>';tr.children[4].firstChild.textContent=+ct.toFixed(2);t.tBodies[0].append(tr);}
    $('w2').textContent=[fr.size?'Fără rețetă: '+[...fr].join(', ')+'.':'',nk.size?'Fără Kg/unitate în Produse: '+[...nk].join(', ')+'.':''].join(' ');}
  $('add').onclick=async()=>{$('e').textContent='';const q=+$('q').value;if(!pr||!(q>0)){$('e').textContent='Alegeți produsul și introduceți cantitatea.';return;}
    const dim=tp(pr)==='doner'?$('sz').value:'',id=wk()+'|'+(+pr.cod)+'|'+dim,ex=PL.find(x=>String(x.id)===id),row=ex?{...ex,cantitate:(+ex.cantitate||0)+q}:{id,saptamana:wk(),produs:+pr.cod,dimensiune:dim,cantitate:q};
    try{await save('Plan',row);if(ex)Object.assign(ex,row);else PL.push(row);$('q').value='';draw();}catch(e){$('e').textContent=e.message;}};
  $('im').onclick=async()=>{$('e').textContent='';const a=luni($('sw').value),b=adaug(a,6),g={};
    O.filter(o=>{const d=nd(o.data);return d>=a&&d<=b&&+o.cantitate>0;}).forEach(o=>{const dim=String(o.unitate).startsWith('doner')?String(o.unitate).split(' ')[1]:'',id=wk()+'|'+(+o.produs)+'|'+dim;(g[id]=g[id]||{id,saptamana:wk(),produs:+o.produs,dimensiune:dim,cantitate:0}).cantitate+=+o.cantitate;});
    const rows=Object.values(g);if(!rows.length){$('e').textContent='Nu există comenzi în '+a+' → '+b+'.';return;}
    if(L().length&&!confirm('Cantitățile din comenzi vor înlocui liniile existente ale acelorași produse. Continuați?'))return;
    try{await saveMany('Plan',rows);rows.forEach(r=>{const ex=PL.find(x=>String(x.id)===r.id);if(ex)Object.assign(ex,r);else PL.push(r);});draw();}catch(e){$('e').textContent=e.message;}};
  $('w').onchange=draw;typ();draw();}
