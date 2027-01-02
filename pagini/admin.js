import{list,save,del,call}from'../js/api.js';
import{combo,nrm,gaseste}from'../js/cautare.js';
import{eticheta}from'../js/utile.js';
import{formular,nextId}from'../js/ui.js';
const T={TransariCategorii:'Tranșare: animale (legătură cu articolul animal)',TransariTaieturi:'Tranșare: tăieturi (legătură cu articolul tăietură)',ArticoleFurnizor:'Articole la furnizori (potrivire facturi)',Articole:'Articole (catalog unic)',CategoriiArticole:'Categorii articole',Situri:'Locații (situri)',Depozite:'Depozite',Setari:'Setări (ex. depozit_intrare / depozit_iesire = ID depozit)',Furnizori:'Furnizori',TipuriAnimale:'Tipuri animale',ProduseCarcasa:'Produse carcasă',Produse:'Produse',Clienti:'Clienți',ProduseClient:'Produse client',Soferi:'Șoferi',DimensiuniDoner:'Dimensiuni döner',DimensiuniBurger:'Dimensiuni burger',Utilizatori:'Utilizatori'};
const L={furnizor_id:'Furnizor',articol_id:'Articol',depozit_id:'Depozit',depozit_implicit_id:'Depozit implicit',denumire_furnizor:'Denumire la furnizor',um_furnizor:'UM la furnizor',factor_kg:'Kg / unitate factură',alias:'Alte nume',tip_articol:'Tip articol',categorie_id:'Categorie',um_baza:'UM bază',kg_per_buc:'Kg / buc',mod_receptie:'Mod recepție',tip_vanzare:'Tip vânzare',sarja_kg:'Șarjă (kg)',valabilitate_zile:'Valabilitate (zile)',urmarire_lot:'Urmărire lot',ordine_afisare:'Ordine',sit_id:'Locație',tip_depozit:'Tip depozit',adresa:'Adresă',cheie:'Cheie',valoare:'Valoare',cod:'Cod',denumire:'Denumire',tip:'Tip',kg_unitate:'Kg',id:'ID',activ:'Activ',nume:'Nume',dimensiune:'Dim. (kg)',gramaj:'Gramaj (g)',min:'Min kg',max:'Max kg',pret_kg:'Preț / kg (lei)',carcas:'Carcas (aduce animale)',mod:'Mod',alias:'Alte nume',utilizator:'Utilizator',parola:'Parolă',rol:'Rol',pagini:'Pagini',scriere:'Scriere'};
const H={pagini:'iesire,facturi sau *',scriere:'Scanari,Comenzi,Plan'},SEL={tip_articol:['MATERIE_PRIMA','ANIMAL','TAIETURA','SEMIPRODUS','PRODUS_FINIT','AMBALAJ'],um_baza:['KG','BUC'],mod_receptie:['STANDARD','ANIMAL_4_PARTI','ANIMAL_BUCATI'],tip_vanzare:['CUTIE','KG','DONER','BURGER'],urmarire_lot:['DA','NU'],tip_depozit:['CARCASE','MATERII_PRIME','PRODUSE_FINITE','MIXT'],carcas:['','TRUE'],mod:['carcasa','bucati'],tip:['cutie','kg','doner','burger'],rol:['admin','user'],activ:['Activ','Inactiv']};
const FKSUB={TransariTaieturi:{categorie:['TransariCategorii','denumire']}};
const AUTO=['Articole','CategoriiArticole','Situri','Depozite','Furnizori','ArticoleFurnizor'],FKS={sit_id:['Situri','denumire'],categorie_id:['CategoriiArticole','denumire'],furnizor_id:['Furnizori','nume'],articol_id:['Articole','denumire'],depozit_id:['Depozite','denumire'],depozit_implicit_id:['Depozite','denumire']};   // tabele cu ID automat; chei străine afișate ca liste
const err=(el,e)=>{el.innerHTML='<p class="err"></p>';el.firstChild.textContent=e.message;};
// ===== Admin structurat în grupuri (fiecare grup are tabelele lui) =====
const GRUPE={catalog:['Catalog',['Articole','CategoriiArticole']],parteneri:['Parteneri',['Clienti','ProduseClient','Furnizori','ArticoleFurnizor','Soferi']],depozite:['Depozite și setări',['Situri','Depozite','Setari']],transare:['Tranșare (configurare)',null],productie:['Producție',['Produse','DimensiuniDoner','DimensiuniBurger']],utilizatori:['Utilizatori și drepturi',null]};
export async function render(el,u,sub='catalog'){
  if(!GRUPE[sub])return tabel(el,u,sub);
  const g=GRUPE[sub];
  if(sub==='utilizatori')return ut(el,u);
  if(sub==='transare'){const m=await import('./admin_transare.js');return m.render(el,u);}
  el.innerHTML='<div class="seg" id="gt" style="flex-wrap:wrap"></div><div id="gb" class="mt"></div>';
  const key='adm_'+sub;let cur=g[1].includes(localStorage.getItem(key))?localStorage.getItem(key):g[1][0];
  const bar=el.querySelector('#gt'),host=el.querySelector('#gb');
  const arata=()=>{bar.innerHTML='';g[1].forEach(t=>{const b=document.createElement('button');b.type='button';b.className='btn'+(t===cur?' p':'');b.textContent=T[t]||t;b.onclick=()=>{cur=t;localStorage.setItem(key,t);arata();};bar.append(b);});tabel(host,u,cur);};
  arata();}
async function tabel(el,u,sub='Produse'){
  if(sub==='ProduseClient')return pc(el);
  if(sub==='Utilizatori')return ut(el,u);
  el.innerHTML='<h2></h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="f" placeholder="Scrieți orice parte…"></label><button class="btn p" id="nw">+ Rând nou</button><span class="mut" id="n"></span></div><div class="sc mt"><table class="tb ed" id="tb"></table></div></div>';
  el.querySelector('h2').textContent=T[sub]||sub;
  const fkOf=h=>(FKSUB[sub]||{})[h]||FKS[h];
  let d,fkd={};try{d=await list(sub);await Promise.all([...new Set([...Object.keys(FKS),...Object.keys(FKSUB[sub]||{})])].filter(k=>d.headers.includes(k)).map(async k=>{fkd[k]=(await list(fkOf(k)[0])).rows;}));}catch(e){return err(el.querySelector('.sc'),e);}
  const tb=el.querySelector('#tb'),f=el.querySelector('#f');
  tb.innerHTML='<thead><tr><th class="n">#</th>'+d.headers.map(h=>'<th>'+(L[h]||h)+'</th>').join('')+'<th class="n"></th></tr></thead><tbody></tbody>';const body=tb.tBodies[0];
  const cell=(h,v,ro)=>{let i;if(fkOf(h)&&fkd[h]){i=document.createElement('select');i.innerHTML='<option value=""></option>'+fkd[h].map(x=>'<option value="'+x.id+'">'+x.id+' · '+String(x[fkOf(h)[1]]??'').replace(/[<&]/g,' ')+'</option>').join('');}
    else if(SEL[h]){i=document.createElement('select');i.innerHTML='<option value=""></option>'+SEL[h].map(o=>'<option>'+o+'</option>').join('');}
    else{i=document.createElement('input');i.placeholder=H[h]||'';if(h==='denumire')i.style.minWidth='260px';}i.value=v??'';if(ro)i.readOnly=true;return i;};
  const num=()=>{const q=nrm(f.value).trim();let n=0;[...body.rows].forEach(tr=>{const hit=!q||nrm([...tr.querySelectorAll('input,select')].map(i=>i.value).join(' ')).includes(q);tr.hidden=!hit;if(hit){n++;tr.firstChild.textContent=n;}});el.querySelector('#n').textContent=n+' rânduri';};
  const row=(r,isNew)=>{const tr=document.createElement('tr'),ins=[],auto=AUTO.includes(sub);tr.innerHTML='<td class="n"></td>';
    d.headers.forEach((h,k)=>{const td=document.createElement('td'),i=cell(h,r[h],k===0&&(!isNew||auto));if(k===0&&auto&&isNew)i.placeholder='auto';ins.push(i);td.append(i);tr.append(td);});
    if(isNew){const a=d.headers.indexOf('activ');if(a>=0)ins[a].value='Activ';}
    const x=document.createElement('td');x.className='n';x.innerHTML='<button class="x" title="Șterge">✕</button>';tr.append(x);
    const flash=c=>{tr.classList.add(c);setTimeout(()=>tr.classList.remove(c),700);};
    const doSave=async()=>{const o={};ins.forEach((j,k)=>o[d.headers[k]]=j.value);try{const rs=await save(sub,o);if(rs&&rs.id!==undefined)ins[0].value=rs.id;ins[0].readOnly=true;tr.dataset.s='1';if(sv)sv.remove();flash('ok');}catch(e){flash('bad');alert(e.message);}};
    let sv=null;if(auto&&isNew){sv=document.createElement('button');sv.className='btn s p';sv.textContent='💾';sv.title='Salvează rândul nou';sv.onclick=doSave;x.prepend(sv);}
    ins.forEach(i=>i.onchange=()=>{if(auto&&!String(ins[0].value).trim())return;if(!auto&&!String(ins[0].value).trim())return;doSave();});
    x.firstChild.onclick=async()=>{const key=ins[0].value;if(key&&!confirm('Sigur ștergeți?'))return;try{if(key)await del(sub,key);tr.remove();num();}catch(e){alert(e.message);}};
    return{tr,ins};};
  d.rows.forEach(r=>body.append(row(r,false).tr));num();f.oninput=num;
  const NUMC=new Set(['kg_per_buc','sarja_kg','valabilitate_zile','ordine_afisare','ordine','factor_kg','pret','pret_kg','kg_unitate','min','max','procent','cantitate','gramaj']);
  el.querySelector('#nw').onclick=()=>{
    const first=d.headers[0],camp=[],auto=AUTO.includes(sub);
    d.headers.forEach((h,k)=>{
      if(k===0&&auto)return;
      const lab=L[h]||h,c={k:h,label:lab};
      if(k===0){c.req=true;const nums=d.rows.map(r=>+r[h]).filter(x=>!isNaN(x));if(nums.length===d.rows.length&&d.rows.length)c.val=String(nextId(d.rows,h));c.hint='Cod unic (nu se mai poate schimba)';}
      if(fkOf(h)&&fkd[h]){c.tip='combo';c.items=fkd[h];const lb=fkOf(h)[1];c.text=x=>(x.cod?x.cod+' · ':'')+(x[lb]??x.id);}
      else if(SEL[h]){c.tip='select';c.opts=SEL[h];}
      else if(/^data|de_la$|scadent/.test(h))c.tip='date';
      else if(NUMC.has(h))c.tip='num';
      if(h==='activ'){c.tip='select';c.opts=['Activ','Inactiv'];c.val='Activ';}
      if(h==='denumire'||h==='nume'||h==='cod')c.req=true;
      camp.push(c);});
    formular({titlu:'Adaugă · '+(T[sub]||sub),campuri:camp,salveaza:async o=>{
      const rs=await save(sub,o);const nr=Object.assign({},o);if(rs&&rs.id!==undefined)nr[first]=rs.id;d.rows.push(nr);
      f.value='';body.prepend(row(nr,false).tr);num();}});};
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
// Arborele de acces: [cheie, titlu, [subpagini: [id, titlu, tabele modificabile]]] sau tabele modificabile pentru secțiunile simple
const TREE=[
 {k:'iesire',t:'Ieșire',ch:[['scanare','Scanare ieșire',['Scanari','Comenzi']],['curse','Curse șoferi',['Livrari','OrdineCurse']]]},
 {k:'intrare',t:'Intrare',w:['Scanari']},
 {k:'receptie',t:'Materii prime intrate',ch:[['scan','Scanare factură',['FacturiIntrate','FacturiLinii']],['facturi','Facturi furnizori',['FacturiIntrate','FacturiLinii']],['marfa','Recepție marfă',['Receptii','ReceptiiLinii','ArticoleFurnizor','Furnizori','FacturiIntrate']],['animale','Intrare animale',['IntrariAnimale','IntrariAnimaleLinii']],['raport','Rapoarte furnizori',[]]]},
 {k:'comenzi',t:'Comenzi',w:['Comenzi']},
 {k:'facturi',t:'Facturi',w:[]},
 {k:'productie',t:'Producție',ch:[['plan','Plan',['Plan','Setari']],['comenzi','Comenzi materii prime',['ComenziFurnizori','Furnizori']],['necesar','Necesar materii',[]],['semiprocesate','Semiprocesate',['ReteteSemi','MateriiPrime']],['materii','Materii prime',['MateriiPrime']],['retete','Rețete',['Retete']]]},
 {k:'transari',t:'Tranșare',ch:[['zilnic','Tranșare (pe zi)',['Transari']],['preturi','Prețuri',['TransariPreturi']],['luna','Tabel lunar + setări',['Transari','TransariCategorii','TransariTaieturi','TransariPreturi']],['raport','Rapoarte',[]]]},
 {k:'locatii',t:'Locații',ch:[['harta','Hartă & locații',['LOCATION']],['lista','Listă locații',[]]]},
 {k:'stoc',t:'Stoc',w:[]},
 {k:'depozit',t:'Depozit',ch:[['stoc','Stoc pe depozit',[]],['miscari','Mișcări',['MiscariStoc']],['transfer','Transfer',['MiscariStoc']],['loturi','Loturi',['Loturi']]]},
 {k:'admin',t:'Admin (semi-admin)',ch:[['catalog','Catalog',['Articole','CategoriiArticole']],['parteneri','Parteneri',['Clienti','ProduseClient','Furnizori','ArticoleFurnizor','Soferi']],['depozite','Depozite și setări',['Situri','Depozite','Setari']],['transare','Tranșare (configurare)',['TransariCategorii','TransariTaieturi','TransariPreturi']],['productie','Producție',['Produse','DimensiuniDoner','DimensiuniBurger']]]}
];
const sumar=r=>{const p=setOf(r.pagini),s=setOf(r.scriere).filter(x=>!x.startsWith('m:'));return(p.includes('*')?'toate paginile':p.length+' secțiuni')+' · '+(s.includes('*')?'modifică tot':s.length+' tabele modificabile')+(p.some(x=>x==='admin'||x.startsWith('admin.'))?' · semi-admin':'');};
async function ut(el,me){
  let U;try{U=(await list('Utilizatori')).rows;}catch(e){el.innerHTML='<h2>Utilizatori</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message;return;}
  el.innerHTML='<h2>Utilizatori</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="f" placeholder="nume utilizator…"></label><button class="btn p" id="nw">+ Utilizator nou</button><span class="mut" id="n"></span></div><div id="np" class="mt" hidden></div><div class="sc mt"><table class="tb" id="t"></table></div><p class="mut">Apăsați pe un utilizator pentru a-i seta accesul.</p></div><div id="ed" class="mt"></div>';
  const $=i=>el.querySelector('#'+i);
  function draw(){const L=gaseste(U,$('f').value,r=>r.utilizator),t=$('t');$('n').textContent=L.length+' utilizatori';t.innerHTML='<thead><tr><th>Utilizator</th><th>Rol</th><th>Acces</th></tr></thead><tbody></tbody>';
    L.forEach(r=>{const tr=document.createElement('tr');tr.className='clk';tr.innerHTML='<td></td><td></td><td></td>';tr.children[0].textContent=r.utilizator;tr.children[1].textContent=r.rol;tr.children[2].textContent=r.rol==='admin'?'Acces total':sumar(r);tr.onclick=()=>edit(r);t.tBodies[0].append(tr);});}
  function edit(r){const ad=r.rol==='admin',P0=new Set(setOf(r.pagini)),S0=new Set(setOf(r.scriere)),aP=P0.has('*'),aS=S0.has('*'),tokM=[...S0].some(x=>x.startsWith('m:'));
    const leaves=[];TREE.forEach(n=>{if(n.ch)n.ch.forEach(([s,t,w])=>leaves.push({id:n.k+'.'+s,g:n.k,s,t,w}));else leaves.push({id:n.k,g:n.k,s:null,t:n.t,w:n.w||[]});});
    const V={},M={};leaves.forEach(l=>{V[l.id]=aP||P0.has(l.g)||(l.s?P0.has(l.id):false)||(l.id==='productie.plan'&&P0.has('plan'));M[l.id]=l.w.length?(aS||(tokM?S0.has('m:'+l.id):l.w.every(x=>S0.has(x)))):false;});
    const e=$('ed');e.innerHTML='<div class="glass pnl"><div class="hd"><b id="en"></b><span class="mut" id="sv"></span><button class="btn s" id="cl">Închide</button></div><div class="bar"><label>Parolă<input id="pw" style="width:170px"></label><label>Rol<select id="rl"><option>user</option><option>admin</option></select></label><button class="btn d s" id="dl">Șterge utilizatorul</button></div><p class="mut" id="nt"></p><div class="bar"><button class="btn s" id="all">Bifează tot</button><button class="btn s" id="none">Debifează tot</button></div><div class="sc mt" id="tw" style="max-height:none"></div></div>';
    const q=i=>e.querySelector('#'+i);q('en').textContent=r.utilizator;q('pw').value=r.parola??'';q('rl').value=r.rol||'user';
    q('nt').textContent=ad?'Administratorii au acces la tot; bifele nu se aplică.':'„Acasă” este vizibilă pentru toți. Apăsați + pentru a deschide o secțiune. „Vede” = poate deschide pagina; „Modifică” = poate scrie în tabelele ei. Secțiunea „Admin” permite un semi-admin: bifați doar subpaginile dorite (Utilizatori rămâne doar pentru administrator).';
    const flash=()=>{q('sv').textContent='Salvat ✓';setTimeout(()=>{if(q('sv'))q('sv').textContent='';},1200);};
    const store=async()=>{const pa=[];TREE.forEach(n=>{if(n.ch){const on=n.ch.filter(([s])=>V[n.k+'.'+s]);if(on.length===n.ch.length)pa.push(n.k);else on.forEach(([s])=>pa.push(n.k+'.'+s));}else if(V[n.k])pa.push(n.k);});
      const sh=new Set(),tk=[];leaves.forEach(l=>{if(M[l.id]){l.w.forEach(x=>sh.add(x));tk.push('m:'+l.id);}});r.pagini=pa.join(',');r.scriere=[...sh,...tk].join(',');
      try{await save('Utilizatori',r);flash();draw();}catch(x){alert(x.message);}};
    const tb=document.createElement('table');tb.className='tb tree';tb.innerHTML='<thead><tr><th>Secțiune</th><th class="c">Vede</th><th class="c">Modifică</th></tr></thead><tbody></tbody>';const body=tb.tBodies[0];
    const mk=(on,dis)=>{const td=document.createElement('td');td.className='c';let c=null;if(dis!==null){c=document.createElement('input');c.type='checkbox';c.checked=!!on;c.disabled=!!dis||ad;td.append(c);}return{td,c};};
    const ac=document.createElement('tr');ac.innerHTML='<td>Acasă</td><td class="c"><input type="checkbox" checked disabled></td><td class="c"></td>';body.append(ac);
    TREE.forEach(n=>{
      if(!n.ch){const l=leaves.find(x=>x.id===n.k),tr=document.createElement('tr'),nm=document.createElement('td');nm.textContent=n.t;const a=mk(V[l.id],false),b=mk(M[l.id],l.w.length?false:null);tr.append(nm,a.td,b.td);body.append(tr);
        a.c.onchange=()=>{V[l.id]=a.c.checked;store();};if(b.c)b.c.onchange=()=>{M[l.id]=b.c.checked;store();};return;}
      const par=document.createElement('tr');par.className='par';const nm=document.createElement('td'),tg=document.createElement('button');tg.className='x tg';tg.type='button';tg.textContent='+';nm.append(tg,' '+n.t);
      const pv=mk(false,false),hasW=n.ch.some(c=>c[2].length),pm=mk(false,hasW?false:null);par.append(nm,pv.td,pm.td);body.append(par);
      const kids=[],rows=[];n.ch.forEach(([s,t,w])=>{const id=n.k+'.'+s,tr=document.createElement('tr');tr.className='sub';tr.hidden=true;const c0=document.createElement('td');c0.textContent=t;const a=mk(V[id],false),b=mk(M[id],w.length?false:null);tr.append(c0,a.td,b.td);body.append(tr);rows.push(tr);kids.push({id,a:a.c,b:b.c,w});});
      const sync=()=>{const vs=kids.map(k=>V[k.id]);pv.c.checked=vs.every(Boolean);pv.c.indeterminate=!pv.c.checked&&vs.some(Boolean);if(pm.c){const ms=kids.filter(k=>k.w.length).map(k=>M[k.id]);pm.c.checked=ms.every(Boolean);pm.c.indeterminate=!pm.c.checked&&ms.some(Boolean);}};
      tg.onclick=()=>{const open=tg.textContent==='+';tg.textContent=open?'−':'+';rows.forEach(t=>t.hidden=!open);};
      kids.forEach(k=>{k.a.onchange=()=>{V[k.id]=k.a.checked;sync();store();};if(k.b)k.b.onchange=()=>{M[k.id]=k.b.checked;sync();store();};});
      pv.c.onchange=()=>{kids.forEach(k=>{V[k.id]=pv.c.checked;k.a.checked=pv.c.checked;});sync();store();};
      if(pm.c)pm.c.onchange=()=>{kids.forEach(k=>{if(k.w.length){M[k.id]=pm.c.checked;k.b.checked=pm.c.checked;}});sync();store();};sync();});
    q('tw').append(tb);
    const setAll=async v=>{leaves.forEach(l=>{V[l.id]=v;M[l.id]=v&&l.w.length>0;});await store();edit(r);};q('all').onclick=()=>setAll(true);q('none').onclick=()=>setAll(false);
    if(ad)e.querySelectorAll('input[type=checkbox]').forEach(i=>i.disabled=true);
    q('pw').onchange=async()=>{r.parola=q('pw').value;try{await save('Utilizatori',r);flash();}catch(x){alert(x.message);}};
    q('rl').onchange=async()=>{r.rol=q('rl').value;try{await save('Utilizatori',r);draw();edit(r);}catch(x){alert(x.message);}};
    q('cl').onclick=()=>{e.innerHTML='';};
    q('dl').onclick=async()=>{if(r.utilizator===me.utilizator){alert('Nu vă puteți șterge propriul cont.');return;}if(!confirm('Ștergeți utilizatorul '+r.utilizator+'?'))return;try{await del('Utilizatori',r.utilizator);U.splice(U.indexOf(r),1);e.innerHTML='';draw();}catch(x){alert(x.message);}};
    e.scrollIntoView({behavior:'smooth',block:'nearest'});}
  $('nw').onclick=()=>{const w=$('np');w.hidden=false;w.innerHTML='<div class="bar"><label class="gr">Utilizator<input id="nu"></label><label class="gr">Parolă<input id="np1"></label><label>Rol<select id="nr"><option>user</option><option>admin</option></select></label><button class="btn p" id="go">Creează</button></div><div class="err" id="ne"></div>';
    $('go').onclick=async()=>{const n=$('nu').value.trim(),p=$('np1').value;if(!n||!p){$('ne').textContent='Introduceți utilizatorul și parola.';return;}if(U.some(x=>String(x.utilizator)===n)){$('ne').textContent='Utilizatorul există deja.';return;}
      const r={utilizator:n,parola:p,rol:$('nr').value,pagini:'',scriere:''};try{await save('Utilizatori',r);U.push(r);w.hidden=true;draw();edit(r);}catch(x){$('ne').textContent=x.message;}};};
  $('f').oninput=draw;draw();}
