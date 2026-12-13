import{list,save,del,call}from'../js/api.js';
import{combo,nrm,gaseste}from'../js/cautare.js';
import{eticheta}from'../js/utile.js';
const T={Produse:'Produse',Clienti:'Clienți',ProduseClient:'Produse client',MateriiPrime:'Materii prime',Retete:'Rețete',Soferi:'Șoferi',DimensiuniDoner:'Dimensiuni döner',Utilizatori:'Utilizatori'};
const L={cod:'Cod',denumire:'Denumire',tip:'Tip',kg_unitate:'Kg',id:'ID',activ:'Activ',nume:'Nume',dimensiune:'Dim. (kg)',min:'Min kg',max:'Max kg',pret_kg:'Preț / kg (lei)',utilizator:'Utilizator',parola:'Parolă',rol:'Rol',pagini:'Pagini',scriere:'Scriere'};
const H={pagini:'iesire,facturi sau *',scriere:'Scanari,Comenzi,Plan'},SEL={tip:['cutie','kg','doner'],rol:['admin','user'],activ:['Activ','Inactiv']};
const err=(el,e)=>{el.innerHTML='<p class="err"></p>';el.firstChild.textContent=e.message;};
export async function render(el,u,sub='Produse'){
  if(sub==='ProduseClient')return pc(el);
  if(sub==='Retete')return rt(el);
  el.innerHTML='<h2></h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="f" placeholder="Scrieți orice parte…"></label><button class="btn p" id="nw">+ Rând nou</button><span class="mut" id="n"></span></div><div class="sc mt"><table class="tb ed" id="tb"></table></div></div>';
  el.querySelector('h2').textContent=T[sub]||sub;
  let d;try{d=await list(sub);}catch(e){return err(el.querySelector('.sc'),e);}
  const tb=el.querySelector('#tb'),f=el.querySelector('#f');
  tb.innerHTML='<thead><tr><th class="n">#</th>'+d.headers.map(h=>'<th>'+(L[h]||h)+'</th>').join('')+'<th class="n"></th></tr></thead><tbody></tbody>';const body=tb.tBodies[0];
  const cell=(h,v,ro)=>{let i;if(SEL[h]){i=document.createElement('select');i.innerHTML='<option value=""></option>'+SEL[h].map(o=>'<option>'+o+'</option>').join('');}
    else{i=document.createElement('input');i.placeholder=H[h]||'';if(h==='denumire')i.style.minWidth='260px';}i.value=v??'';if(ro)i.readOnly=true;return i;};
  const num=()=>{const q=nrm(f.value).trim();let n=0;[...body.rows].forEach(tr=>{const hit=!q||nrm([...tr.querySelectorAll('input,select')].map(i=>i.value).join(' ')).includes(q);tr.hidden=!hit;if(hit){n++;tr.firstChild.textContent=n;}});el.querySelector('#n').textContent=n+' rânduri';};
  const row=(r,isNew)=>{const tr=document.createElement('tr'),ins=[];tr.innerHTML='<td class="n"></td>';
    d.headers.forEach((h,k)=>{const td=document.createElement('td'),i=cell(h,r[h],k===0&&!isNew);ins.push(i);td.append(i);tr.append(td);});
    if(isNew){const a=d.headers.indexOf('activ');if(a>=0)ins[a].value='Activ';}
    const x=document.createElement('td');x.className='n';x.innerHTML='<button class="x" title="Șterge">✕</button>';tr.append(x);
    const flash=c=>{tr.classList.add(c);setTimeout(()=>tr.classList.remove(c),700);};
    ins.forEach(i=>i.onchange=async()=>{if(!String(ins[0].value).trim())return;const o={};ins.forEach((j,k)=>o[d.headers[k]]=j.value);
      try{await save(sub,o);ins[0].readOnly=true;flash('ok');}catch(e){flash('bad');alert(e.message);}});
    x.firstChild.onclick=async()=>{const key=ins[0].value;if(key&&!confirm('Sigur ștergeți?'))return;try{if(key)await del(sub,key);tr.remove();num();}catch(e){alert(e.message);}};
    return{tr,ins};};
  d.rows.forEach(r=>body.append(row(r,false).tr));num();f.oninput=num;
  el.querySelector('#nw').onclick=()=>{f.value='';num();const n=row({},true);body.prepend(n.tr);num();n.ins[0].focus();};
  if(sub==='Clienti'){const b=document.createElement('button');b.className='btn';b.textContent='Dezactivează clienții fără comenzi (60 zile)';
    b.onclick=async()=>{b.disabled=true;try{const r=await call('clientiAuto');alert(r.ok+' clienți au fost trecuți pe Inactiv.');render(el,u,sub);}catch(e){alert(e.message);b.disabled=false;}};el.querySelector('.bar').append(b);}}
async function pc(el){
  el.innerHTML='<h2>Produse client</h2><div class="glass pnl"><label class="mut">Client<div id="pcc"></div></label><div id="bx" hidden><div class="bar mt"><label class="gr">Produs de adăugat<div id="pcp"></div></label><button class="btn p" id="pa">+ Adaugă produs</button></div><div class="err" id="e"></div><div class="sc mt"><table class="tb ed" id="pt"></table></div></div></div>';
  let C,P,PC;try{[C,P,PC]=(await Promise.all(['Clienti','Produse','ProduseClient'].map(list))).map(x=>x.rows);}catch(e){return err(el.querySelector('.pnl'),e);}
  const $=i=>el.querySelector('#'+i);let cl=null,pr=null;
  const draw=()=>{const t=$('pt');t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Produs</th><th>Preț (lei)</th><th class="n"></th></tr></thead><tbody></tbody>';
    const m=PC.filter(x=>x.client===cl.denumire);if(!m.length)t.tBodies[0].innerHTML='<tr><td colspan="5" class="mut">Clientul nu are produse. Adăugați cu butonul de mai sus.</td></tr>';
    m.forEach((r,i)=>{const p=P.find(x=>+x.cod===+r.produs)||{},tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td></td><td><input type="number" step="any" style="width:100px"></td><td class="n"><button class="x" title="Șterge">✕</button></td>';const c=tr.children,inp=c[3].firstChild;
      c[0].textContent=i+1;c[1].textContent=r.produs;c[2].textContent=p.denumire||'';inp.value=r.pret??'';
      inp.onchange=async()=>{r.pret=inp.value;try{await save('ProduseClient',r);}catch(e){alert(e.message);}};
      c[4].firstChild.onclick=async()=>{if(!confirm('Eliminați produsul din lista clientului?'))return;try{await del('ProduseClient',r.id);PC.splice(PC.indexOf(r),1);draw();}catch(e){alert(e.message);}};t.tBodies[0].append(tr);});};
  const cp=combo($('pcp'),{items:P,text:eticheta,placeholder:'Căutați produsul (cod sau nume)…',onPick:x=>pr=x});
  combo($('pcc'),{items:C,text:x=>x.denumire,placeholder:'Căutați clientul…',onPick:x=>{cl=x;$('bx').hidden=!x;if(x)draw();}});
  $('pa').onclick=async()=>{$('e').textContent='';if(!cl||!pr){$('e').textContent='Alegeți produsul.';return;}const id=cl.denumire+'|'+pr.cod;
    if(PC.some(x=>x.id===id)){$('e').textContent='Produsul este deja în listă.';return;}const r={id,client:cl.denumire,produs:pr.cod,pret:''};
    try{await save('ProduseClient',r);PC.push(r);cp.clear();pr=null;draw();}catch(e){$('e').textContent=e.message;}};}
async function rt(el){
  let P,M,R;try{[P,M,R]=(await Promise.all(['Produse','MateriiPrime','Retete'].map(list))).map(x=>x.rows);}catch(e){el.innerHTML='<h2>Rețete</h2>';const d=document.createElement('div');el.append(d);return err(d,e);}
  const mp=c=>M.find(x=>+x.cod===+c)||{},rc=c=>R.filter(r=>+r.produs===+c),cost=c=>rc(c).reduce((a,r)=>a+(+r.procent||0)/100*(+mp(r.materie).pret_kg||0),0),$=i=>el.querySelector('#'+i);
  function lista(){el.innerHTML='<h2>Rețete</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare produs<input id="f" placeholder="cod sau nume…"></label><span class="mut" id="n"></span></div><div class="sc mt"><table class="tb" id="t"></table></div></div>';
    const draw=()=>{const l=gaseste(P,$('f').value,eticheta),t=$('t');$('n').textContent=l.length+' produse';t.innerHTML='<thead><tr><th>Cod</th><th>Produs</th><th class="r">Ingrediente</th><th class="r">Cost / kg (lei)</th></tr></thead><tbody></tbody>';
      l.forEach(p=>{const tr=document.createElement('tr'),n=rc(p.cod).length;tr.className='clk';tr.innerHTML='<td></td><td></td><td class="r"></td><td class="r"></td>';const c=tr.children;c[0].textContent=p.cod;c[1].textContent=p.denumire;c[2].textContent=n||'—';c[3].textContent=n?+cost(p.cod).toFixed(2):'—';tr.onclick=()=>editor(p);t.tBodies[0].append(tr);});};
    $('f').oninput=draw;draw();}
  function editor(p){el.innerHTML='<h2>Rețetă</h2><div class="glass pnl"><div class="bar"><b class="gr" id="pn"></b><button class="btn s" id="bk">← Înapoi</button></div><div class="bar mt"><label class="gr">Materie primă<div id="mp"></div></label><label>Procent %<input id="pc" type="number" step="any" min="0" style="width:110px"></label><button class="btn p" id="ad">Adaugă</button></div><div class="err" id="e"></div><div class="sc mt"><table class="tb ed" id="t"></table></div><p id="sm" class="mt"></p></div>';
    $('pn').textContent=p.cod+' · '+p.denumire;$('bk').onclick=lista;let m=null;
    const mc=combo($('mp'),{items:M,text:eticheta,placeholder:'Căutați materia primă (cod sau nume)…',onPick:x=>m=x});
    function draw(){const t=$('t'),l=rc(p.cod);t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Materie primă</th><th class="r">Preț / kg</th><th>Procent %</th><th class="r">Cost / kg produs</th><th class="n"></th></tr></thead><tbody></tbody>';
      if(!l.length)t.tBodies[0].innerHTML='<tr><td colspan="7" class="mut">Nicio materie primă. Adăugați mai sus.</td></tr>';
      l.forEach((r,i)=>{const x=mp(r.materie),tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td></td><td class="r"></td><td><input type="number" step="any" min="0" style="width:90px"></td><td class="r"></td><td class="n"><button class="x" title="Șterge">✕</button></td>';const c=tr.children;
        c[0].textContent=i+1;c[1].textContent=r.materie;c[2].textContent=x.denumire||'(necunoscută)';c[3].textContent=x.pret_kg??'';c[4].firstChild.value=r.procent;c[5].textContent=+((+r.procent||0)/100*(+x.pret_kg||0)).toFixed(3);
        c[4].firstChild.onchange=async e=>{r.procent=e.target.value;try{await save('Retete',r);draw();}catch(x2){$('e').textContent=x2.message;}};
        c[6].firstChild.onclick=async()=>{try{await del('Retete',r.id);R.splice(R.indexOf(r),1);draw();}catch(x2){$('e').textContent=x2.message;}};t.tBodies[0].append(tr);});
      const s=l.reduce((a,r)=>a+(+r.procent||0),0),sm=$('sm');sm.textContent='Total procente: '+(+s.toFixed(2))+'%'+(Math.abs(s-100)>0.001?' (ar trebui să fie 100%)':' ✓')+' · Cost materii prime: '+(+cost(p.cod).toFixed(2))+' lei / kg produs';sm.className=Math.abs(s-100)>0.001&&l.length?'err mt':'mt';}
    $('ad').onclick=async()=>{$('e').textContent='';const q=+$('pc').value;if(!m||!(q>0)){$('e').textContent='Alegeți materia primă și procentul.';return;}
      const id=p.cod+'|'+m.cod,ex=R.find(r=>String(r.id)===id),row=ex||{id,produs:p.cod,materie:m.cod,procent:0};row.procent=q;
      try{await save('Retete',row);if(!ex)R.push(row);$('pc').value='';mc.clear();m=null;draw();}catch(e){$('e').textContent=e.message;}};
    draw();}
  lista();}
