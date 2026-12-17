import{list,save,del,call}from'../js/api.js';
import{combo,nrm,gaseste}from'../js/cautare.js';
import{eticheta}from'../js/utile.js';
const T={Produse:'Produse',Clienti:'Clienți',ProduseClient:'Produse client',Soferi:'Șoferi',DimensiuniDoner:'Dimensiuni döner',DimensiuniBurger:'Dimensiuni burger',Utilizatori:'Utilizatori'};
const L={cod:'Cod',denumire:'Denumire',tip:'Tip',kg_unitate:'Kg',id:'ID',activ:'Activ',nume:'Nume',dimensiune:'Dim. (kg)',gramaj:'Gramaj (g)',min:'Min kg',max:'Max kg',pret_kg:'Preț / kg (lei)',utilizator:'Utilizator',parola:'Parolă',rol:'Rol',pagini:'Pagini',scriere:'Scriere'};
const H={pagini:'iesire,facturi sau *',scriere:'Scanari,Comenzi,Plan'},SEL={tip:['cutie','kg','doner','burger'],rol:['admin','user'],activ:['Activ','Inactiv']};
const err=(el,e)=>{el.innerHTML='<p class="err"></p>';el.firstChild.textContent=e.message;};
export async function render(el,u,sub='Produse'){
  if(sub==='ProduseClient')return pc(el);
  if(sub==='Utilizatori')return ut(el,u);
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

const setOf=s=>String(s??'').split(',').map(x=>x.trim()).filter(Boolean);
const PAG=[['intrare','Intrare (scanare producție)'],['comenzi','Comenzi'],['facturi','Facturi'],['stoc','Stoc']];
const PROD=[['plan','Plan'],['necesar','Necesar materii'],['semiprocesate','Semiprocesate'],['materii','Materii prime'],['retete','Rețete']];
const TRN=[['zilnic','Tranșare (introducere pe zi)'],['preturi','Prețuri tranșare'],['luna','Tabel lunar tranșare'],['raport','Rapoarte tranșare']];
const IES=[['scanare','Scanare ieșire'],['curse','Curse șoferi']],LOC=[['harta','Hartă & locații'],['lista','Listă locații']];
const GR=[['iesire','Ieșire',IES],['productie','Producție',PROD],['transari','Tranșare',TRN],['locatii','Locații',LOC]];
const SCR=[['Comenzi','Comenzi: adaugă / modifică / șterge linii',['Comenzi']],['Scanari','Înregistrare scanări Intrare / Ieșire',['Scanari']],['Plan','Plan de producție (Necesar)',['Plan']],['Retete','Rețete produse',['Retete']],['Semi','Semiprocesate (rețete + prețuri)',['ReteteSemi','MateriiPrime']],['MP','Materii prime (preț, categorie)',['MateriiPrime']],['Liv','Curse: marcare «Livrat» și ordinea clienților',['Livrari','OrdineCurse']],['Loc','Locații: modificare (oraș, detalii, poză, coordonate)',['LOCATION']],['Tr','Tranșare: introducere date zilnice',['Transari']],['TrS','Tranșare: setări (categorii, tăieturi, prețuri)',['TransariCategorii','TransariTaieturi','TransariPreturi']],['PC','Produse client',['ProduseClient']],['Produse','Produse',['Produse']],['Clienti','Clienți',['Clienti']],['Soferi','Șoferi',['Soferi']],['Dim','Dimensiuni döner / burger',['DimensiuniDoner','DimensiuniBurger']]];
const sumar=r=>{const p=setOf(r.pagini),s=setOf(r.scriere);return(p.includes('*')?'toate paginile':p.length+' pagini')+' · '+(s.includes('*')?'modifică tot':s.length+' tabele modificabile');};
async function ut(el,me){
  let U;try{U=(await list('Utilizatori')).rows;}catch(e){el.innerHTML='<h2>Utilizatori</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message;return;}
  el.innerHTML='<h2>Utilizatori</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="f" placeholder="nume utilizator…"></label><button class="btn p" id="nw">+ Utilizator nou</button><span class="mut" id="n"></span></div><div id="np" class="mt" hidden></div><div class="sc mt"><table class="tb" id="t"></table></div><p class="mut">Apăsați pe un utilizator pentru a-i seta accesul prin bife.</p></div><div id="ed" class="mt"></div>';
  const $=i=>el.querySelector('#'+i);
  function draw(){const L=gaseste(U,$('f').value,r=>r.utilizator),t=$('t');$('n').textContent=L.length+' utilizatori';t.innerHTML='<thead><tr><th>Utilizator</th><th>Rol</th><th>Acces</th></tr></thead><tbody></tbody>';
    L.forEach(r=>{const tr=document.createElement('tr');tr.className='clk';tr.innerHTML='<td></td><td></td><td></td>';tr.children[0].textContent=r.utilizator;tr.children[1].textContent=r.rol;tr.children[2].textContent=r.rol==='admin'?'Acces total':sumar(r);tr.onclick=()=>edit(r);t.tBodies[0].append(tr);});}
  const box=(txt,on,fn,cls)=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=!!on;c.onchange=()=>fn(c.checked,c);if(cls)l.className=cls;l.append(c);const s=document.createElement('span');s.textContent=txt;l.append(s);return l;};
  function edit(r){const ad=r.rol==='admin',P0=new Set(setOf(r.pagini)),S0=new Set(setOf(r.scriere)),aP=P0.has('*'),aS=S0.has('*');
    const pg={},gs={},sc={};PAG.forEach(([k])=>pg[k]=aP||P0.has(k));
    GR.forEach(([g,,L])=>L.forEach(([k])=>gs[g+'.'+k]=aP||P0.has(g)||P0.has(g+'.'+k)||(g==='productie'&&k==='plan'&&P0.has('plan'))));
    SCR.forEach(([k,,m])=>sc[k]=aS||m.every(x=>S0.has(x)));
    const e=$('ed');e.innerHTML='<div class="glass pnl"><div class="hd"><b id="en"></b><span class="mut" id="sv"></span><button class="btn s" id="cl">Închide</button></div><div class="bar"><label>Parolă<input id="pw" style="width:170px"></label><label>Rol<select id="rl"><option>user</option><option>admin</option></select></label><button class="btn d s" id="dl">Șterge utilizatorul</button></div><p class="mut" id="nt"></p><h3 style="margin:14px 0 8px">Pagini vizibile</h3><div class="perm" id="pp"></div><h3 style="margin:14px 0 8px">Poate modifica</h3><div class="perm" id="ps"></div></div>';
    const q=i=>e.querySelector('#'+i);q('en').textContent=r.utilizator;q('pw').value=r.parola??'';q('rl').value=r.rol||'user';
    q('nt').textContent=ad?'Administratorii au acces la tot; bifele nu se aplică.':'Pagina „Acasă” este vizibilă pentru toți. Bifați ce poate vedea și ce poate modifica acest utilizator.';
    const flash=()=>{q('sv').textContent='Salvat ✓';setTimeout(()=>{if(q('sv'))q('sv').textContent='';},1200);};
    const store=async()=>{const pa=PAG.filter(([k])=>pg[k]).map(([k])=>k);
      GR.forEach(([g,,L])=>{const on=L.filter(([k])=>gs[g+'.'+k]);if(on.length===L.length)pa.push(g);else on.forEach(([k])=>pa.push(g+'.'+k));});
      const sh=new Set();SCR.forEach(([k,,m])=>{if(sc[k])m.forEach(x=>sh.add(x));});r.pagini=pa.join(',');r.scriere=[...sh].join(',');
      try{await save('Utilizatori',r);flash();draw();}catch(x){alert(x.message);}};
    const pp=q('pp');PAG.forEach(([k,l])=>pp.append(box(l,pg[k],v=>{pg[k]=v;store();})));
    GR.forEach(([g,t,L])=>{const kids=[],ind=()=>{par.firstChild.checked=L.every(([x])=>gs[g+'.'+x]);par.firstChild.indeterminate=!par.firstChild.checked&&L.some(([x])=>gs[g+'.'+x]);};
      const par=box(t+' (toate)',L.every(([k])=>gs[g+'.'+k]),v=>{L.forEach(([k])=>gs[g+'.'+k]=v);kids.forEach(c=>c.firstChild.checked=v);store();});pp.append(par);
      L.forEach(([k,l])=>{const b=box(l,gs[g+'.'+k],v=>{gs[g+'.'+k]=v;ind();store();},'sub');kids.push(b);pp.append(b);});ind();});
    const ps=q('ps');SCR.forEach(([k,l])=>ps.append(box(l,sc[k],v=>{sc[k]=v;store();})));
    if(ad)e.querySelectorAll('.perm input').forEach(i=>i.disabled=true);
    q('pw').onchange=async()=>{r.parola=q('pw').value;try{await save('Utilizatori',r);flash();}catch(x){alert(x.message);}};
    q('rl').onchange=async()=>{r.rol=q('rl').value;try{await save('Utilizatori',r);draw();edit(r);}catch(x){alert(x.message);}};
    q('cl').onclick=()=>{e.innerHTML='';};
    q('dl').onclick=async()=>{if(r.utilizator===me.utilizator){alert('Nu vă puteți șterge propriul cont.');return;}if(!confirm('Ștergeți utilizatorul '+r.utilizator+'?'))return;try{await del('Utilizatori',r.utilizator);U.splice(U.indexOf(r),1);e.innerHTML='';draw();}catch(x){alert(x.message);}};
    e.scrollIntoView({behavior:'smooth',block:'nearest'});}
  $('nw').onclick=()=>{const w=$('np');w.hidden=false;w.innerHTML='<div class="bar"><label class="gr">Utilizator<input id="nu"></label><label class="gr">Parolă<input id="np1"></label><label>Rol<select id="nr"><option>user</option><option>admin</option></select></label><button class="btn p" id="go">Creează</button></div><div class="err" id="ne"></div>';
    $('go').onclick=async()=>{const n=$('nu').value.trim(),p=$('np1').value;if(!n||!p){$('ne').textContent='Introduceți utilizatorul și parola.';return;}if(U.some(x=>String(x.utilizator)===n)){$('ne').textContent='Utilizatorul există deja.';return;}
      const r={utilizator:n,parola:p,rol:$('nr').value,pagini:'',scriere:''};try{await save('Utilizatori',r);U.push(r);w.hidden=true;draw();edit(r);}catch(x){$('ne').textContent=x.message;}};};
  $('f').oninput=draw;draw();}
