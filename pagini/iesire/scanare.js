import{list,save,saveMany,del}from'../../js/api.js';
import{parse,sizeOf}from'../../js/cod_bare.js';
import{nd,today,beep,uid,eticheta,parseUnit,kgBurger,unitFor,TOL}from'../../js/utile.js';
import{combo,gaseste}from'../../js/cautare.js';
import{scanner}from'../../js/scanare.js';
import{mutabil}from'../../js/mutare.js';
const f1=v=>+(+v).toFixed(2);
export async function render(el,u){
  let P,C,D,S,SB,O,SC,PC;
  try{[P,C,D,S,SB,O,SC,PC]=(await Promise.all(['Produse','Clienti','Soferi','DimensiuniDoner','DimensiuniBurger','Comenzi','Scanari','ProduseClient'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Ieșire</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Ieșire</h2><div class="glass pnl"><div class="bar"><label>Data<input type="date" id="d"></label><label>Șofer<select id="fd"></select></label><label class="gr">Căutare client<input id="f" placeholder="Scrieți orice parte din nume…"></label></div><p class="err" id="rn" hidden>Dată trecută — doar vizualizare (nu se poate scana, adăuga sau modifica).</p></div><div id="w"></div>';
  const $=i=>el.querySelector('#'+i),PM=c=>P.find(x=>+x.cod===+c)||{},tp=p=>String(p.tip),adm=u.rol==='admin';
  let cust='',dr='',scans=[],sc=null,active='',busy=false;$('d').value=today();
  const date=()=>$('d').value,ro=()=>date()<today(),ofDay=d=>O.filter(o=>nd(o.data)===date()&&o.sofer===d&&+o.cantitate>0);
  const prior=(n,d)=>SC.filter(s=>s.tip==='iesire'&&s.client===n&&nd(s.data)===date()&&(!s.sofer||s.sofer===d)),done=(n,d)=>prior(n,d).length>0;
  const drivers=()=>[...new Set(O.filter(o=>nd(o.data)===date()&&+o.cantitate>0).map(o=>o.sofer||''))].sort();
  function fillDr(){const v=$('fd').value;$('fd').innerHTML='<option value="">Toți șoferii</option>'+drivers().map(d=>'<option value="'+d+'">'+(d||'(fără șofer)')+'</option>').join('');$('fd').value=[...$('fd').options].some(o=>o.value===v)?v:'';}
  // ===== linii de comandă: același produs (+ dimensiune / gramaj) se adună într-o singură linie =====
  const lines=()=>{const g={};ofDay(dr).filter(o=>o.client===cust).forEach(o=>{const p=PM(o.produs),x=parseUnit(o.unitate);let suf,need;
      if(x.k==='doner'){suf='d'+x.sz;need=+o.cantitate;}else if(x.k==='burger'){suf='b'+x.g;need=kgBurger(o);}else if(x.k==='kg'){suf='k';need=+o.cantitate;}else{suf='c';need=+o.cantitate;}
      const key=(+o.produs)+'|'+suf,l=g[key]=g[key]||{key,suf,prod:+o.produs,cod:o.produs,name:p.denumire||o.produs,kind:x.k,sz:x.sz||'',gr:x.g||'',need:0};l.need+=need;});
    return Object.values(g).sort((a,b)=>a.prod-b.prod||String(a.suf).localeCompare(b.suf,undefined,{numeric:true}));};
  const cnt=l=>l.kind==='doner'||l.kind==='cutii';
  const keyOf=(s,L)=>{if(s.linie)return(+s.produs)+'|'+s.linie;const p=PM(s.produs);if(tp(p)==='doner')return(+s.produs)+'|d'+sizeOf(+s.kg,S);const c=L.filter(x=>x.prod===+s.produs);return c.length?c[0].key:(+s.produs)+'|k';};
  const got=(l,L)=>{let g=0;const a=s=>{if(keyOf(s,L)===l.key)g+=cnt(l)?1:+s.kg;};prior(cust,dr).forEach(a);scans.forEach(a);return g;};
  const full=(l,L)=>cnt(l)?got(l,L)>=l.need:got(l,L)>=l.need-TOL;
  const lbl=l=>l.kind==='doner'?l.sz+' kg':l.kind==='burger'?l.gr+' g':'';
  const fmt=(l,v)=>cnt(l)?f1(v):f1(v)+' kg';
  const msg=(t,ok)=>{const m=$('m');if(!m)return;m.className='msg mt '+(ok?'ok':'bad');m.textContent=t;beep(ok);};
  // ===== listă: câte un tabel pentru fiecare șofer =====
  function custs(){cust='';scans=[];if(sc){sc.stop();sc=null;}fillDr();$('rn').hidden=!ro();const w=$('w');w.innerHTML='';
    const q=$('f').value,fd=$('fd').value,ds=drivers().filter(d=>!$('fd').value||d===fd);let any=false;
    ds.forEach(d=>{const all=ofDay(d),names=gaseste([...new Set(all.map(o=>o.client))],q,x=>x+' '+d);if(!names.length)return;any=true;
      const ie=names.filter(n=>done(n,d)).length,p=document.createElement('div');p.className='glass pnl mt';p.dataset.mid='d:'+d;
      p.innerHTML='<div class="hd"><b></b><span class="mut"></span></div><div class="sc"><table class="tb"></table></div>';p.querySelector('b').textContent='Șofer: '+(d||'(fără șofer)');p.querySelector('.mut').textContent=ie+' / '+names.length+' ieșiți';
      const t=p.querySelector('table');t.innerHTML='<thead><tr><th>Client</th><th class="r" data-s>Linii</th><th>Stare</th></tr></thead><tbody></tbody>';
      names.forEach(n=>{const tr=document.createElement('tr');tr.className='clk';tr.innerHTML='<td></td><td class="r"></td><td></td>';const c=tr.children;c[0].textContent=n;c[1].textContent=new Set(all.filter(o=>o.client===n).map(o=>o.produs+'|'+o.unitate)).size;
        c[2].innerHTML=done(n,d)?'<span class="tag ok">Ieșit</span>':'<span class="tag">În așteptare</span>';tr.onclick=()=>pick(n,d);t.tBodies[0].append(tr);});w.append(p);});
    if(!any)w.innerHTML='<div class="glass pnl mt"><span class="mut">Nu există comenzi la data aleasă.</span></div>';else mutabil([w],{key:'iesire-sofer'});}
  // ===== client deschis =====
  function pick(n,d){cust=n;dr=d;scans=[];active='';
    if(ro()||done(n,d))return vizual();scanView();}
  function vizual(){const w=$('w'),L=lines();w.innerHTML='<div class="glass pnl mt"><div class="bar"><b class="gr" id="cn"></b><button class="btn s" id="bk">← Înapoi</button></div><p class="'+(ro()?'err':'mut')+'">'+(ro()?'Dată trecută — doar vizualizare (nu se poate scana, adăuga sau modifica).':'Ieșit — doar vizualizare (nu se mai poate scana).')+'</p><div class="sc"><table class="tb" id="t"></table></div><div class="bar mt" id="ab"></div></div>';
    $('cn').textContent=cust+' · '+(dr||'(fără șofer)');$('bk').onclick=custs;const t=$('t');t.innerHTML='<thead><tr><th>Cod</th><th>Produs</th><th>Dim. / Gramaj</th><th class="r">Comandat</th><th class="r">Ieșit</th></tr></thead><tbody></tbody>';
    L.forEach(l=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td></td><td class="r"></td><td class="r"></td>';const c=tr.children;c[0].textContent=l.cod;c[1].textContent=l.name;c[2].textContent=lbl(l);c[3].textContent=fmt(l,l.need);c[4].textContent=fmt(l,got(l,L));t.tBodies[0].append(tr);});
    if(adm&&!ro()){const b=document.createElement('button');b.className='btn';b.textContent='Redeschide pentru scanare (admin)';b.onclick=()=>{if(confirm('Redeschideți clientul pentru scanare?'))scanView();};$('ab').append(b);}}
  function scanView(){const w=$('w');
    w.innerHTML='<div class="glass pnl mt"><div class="bar"><b class="gr" id="cn"></b><button class="btn s" id="bk">← Înapoi</button></div><div id="sc" class="mt"></div><div class="msg mt" id="m"></div><div class="sc mt"><table class="tb" id="t"></table></div><div id="ps" class="mt"></div><details id="ad" class="mt"><summary class="btn">+ Adaugă produs în comandă</summary><div class="bar mt"><label class="gr">Produs<div id="cp"></div></label><label id="szl">Dim. (kg)<select id="asz"></select></label><label id="grl">Gramaj (g)<select id="agr"></select></label><label id="mdl">Mod<select id="amd"><option value="buc">buc</option><option value="kg">kg</option></select></label><label>Cantitate<input id="aq" type="number" inputmode="decimal" min="0" step="any" style="width:110px"></label><button class="btn p" id="aadd">Adaugă</button></div></details><button class="btn p mt" style="width:100%" id="fin">Finalizează</button></div>';
    $('cn').textContent=cust+' · '+(dr||'(fără șofer)');sc=scanner($('sc'),scan);
    $('bk').onclick=()=>{if(sc)sc.stop();custs();};$('fin').onclick=finish;
    $('asz').innerHTML=S.map(x=>'<option>'+x.dimensiune+'</option>').join('');$('agr').innerHTML=SB.map(x=>'<option>'+x.gramaj+'</option>').join('');
    let ap=null;const sync=()=>{const t=ap?tp(ap):'';$('szl').style.display=t==='doner'?'':'none';$('grl').style.display=t==='burger'?'':'none';$('mdl').style.display=t==='burger'?'':'none';};
    combo($('cp'),{items:P.filter(x=>PC.some(c=>c.client===cust&&+c.produs===+x.cod)),text:eticheta,placeholder:'Căutați produsul (cod sau nume)…',onPick:x=>{ap=x;sync();}});sync();
    $('aadd').onclick=async()=>{const q=+$('aq').value;if(!ap)return msg('Alegeți produsul (doar produsele clientului)',0);if(!(q>0))return msg('Introduceți cantitatea',0);
      const un=unitFor(ap,$('asz').value,$('agr').value,$('amd').value),ex=ofDay(dr).find(o=>o.client===cust&&+o.produs===+ap.cod&&o.unitate===un);   // se adună la linia existentă
      const o=ex||{id:uid(),data:date(),client:cust,sofer:dr,produs:ap.cod,cantitate:0,unitate:un};o.cantitate=(+o.cantitate||0)+q;
      try{await save('Comenzi',o);if(!ex)O.push(o);$('aq').value='';$('ad').open=false;draw();sc.focus();msg('Produs adăugat: '+ap.denumire,1);}catch(e){msg(e.message,0);}};
    draw();prior_();}
  // scanările deja salvate (după „Redeschide”): fiecare poate fi ștearsă
  function prior_(){const b=$('ps');if(!b)return;const r=prior(cust,dr);if(!r.length||!adm){b.innerHTML='';return;}
    b.innerHTML='<div class="hd"><b>Scanări salvate ('+r.length+')</b><span class="mut">se pot șterge individual</span></div><div class="sc"><table class="tb" id="pt"></table></div>';
    const t=b.querySelector('#pt');t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Produs</th><th class="r">Kg</th><th>Cod de bare</th><th class="n"></th></tr></thead><tbody></tbody>';
    r.forEach((s,i)=>{const p=PM(s.produs),tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td></td><td class="r"></td><td></td><td class="n"><button class="x" title="Șterge scanarea">✕</button></td>';const c=tr.children;
      c[0].textContent=i+1;c[1].textContent=s.produs;c[2].textContent=p.denumire||'';c[3].textContent=+(+s.kg).toFixed(2);c[4].textContent=String(s.cod_bara);
      c[5].firstChild.onclick=async()=>{if(!confirm('Ștergeți această scanare ('+(p.denumire||s.produs)+', '+s.kg+' kg)?'))return;try{await del('Scanari',s.id);SC.splice(SC.indexOf(s),1);draw();prior_();msg('Scanare ștearsă',1);}catch(e){msg(e.message,0);}};t.tBodies[0].append(tr);});}
  function draw(){const L=lines(),t=$('t');if(!t)return;t.innerHTML='<thead><tr><th>Cod</th><th>Produs</th><th>Dim. / Gramaj</th><th class="r">Comandat</th><th class="r">Scanat</th><th></th></tr></thead><tbody></tbody>';
    if(!L.length){t.tBodies[0].innerHTML='<tr><td colspan="6" class="err">Clientul nu are produse în comandă. Adăugați mai jos.</td></tr>';$('ad').open=true;}
    L.forEach(l=>{const g=got(l,L),ok=full(l,L),tr=document.createElement('tr');tr.className=(ok?'dn ':'')+(!cnt(l)&&l.key===active?'act':'');tr.innerHTML='<td></td><td></td><td></td><td class="r"></td><td class="r"></td><td></td>';const c=tr.children;
      c[0].textContent=l.cod;c[1].textContent=l.name;c[2].textContent=lbl(l);c[3].textContent=fmt(l,l.need)+(cnt(l)?'':' (±'+TOL+')');c[4].textContent=fmt(l,g);c[5].textContent=ok?'✓':'';
      if(!cnt(l)&&L.filter(x=>x.prod===l.prod).length>1){tr.style.cursor='pointer';tr.title='Atingeți pentru a alege linia în care se scanează';tr.onclick=()=>{active=l.key;draw();if(sc)sc.focus();};}
      t.tBodies[0].append(tr);});}
  function scan(v){v=v.trim();if(!v||busy)return;const b=parse(v);if(!b)return msg('Cod invalid',0);
    const p=PM(b.product);if(!p.cod)return msg('Produs necunoscut: '+b.product,0);
    if(PC.some(c=>c.client===cust)&&!PC.some(c=>c.client===cust&&+c.produs===+b.product))return msg('Produsul NU aparține clientului: '+p.denumire,0);
    const L=lines();let l,linie;
    if(tp(p)==='doner'){const z=sizeOf(b.kg,S);if(z===null)return msg('Greutate în afara dimensiunilor ('+b.kg+' kg)',0);
      l=L.find(x=>x.prod===+b.product&&x.kind==='doner'&&x.sz===String(z));if(!l)return msg('NU este în comandă: '+p.denumire+' '+z+' kg',0);
      if(got(l,L)>=l.need)return msg('Cantitate depășită: '+p.denumire,0);}
    else{const cand=L.filter(x=>x.prod===+b.product);if(!cand.length)return msg('NU este în comandă: '+p.denumire,0);
      l=cand.find(x=>x.key===active)||cand.find(x=>!full(x,L))||cand[0];const g=got(l,L);
      const peste=cnt(l)?g+1>l.need:g+b.kg>l.need+TOL;
      if(peste){const ok=confirm(cnt(l)?'Depășiți comanda pentru '+p.denumire+' (comandat '+f1(l.need)+'). Adăugați oricum?':'Cu această cutie ('+b.kg+' kg) se depășește comanda pentru '+p.denumire+': '+f1(g+b.kg)+' kg față de '+f1(l.need)+' kg (±'+TOL+'). Adăugați oricum?');
        if(sc)sc.focus();if(!ok)return msg('Respins: depășește comanda',0);}}
    linie=l.suf;scans.push({produs:+b.product,kg:b.kg,cod_bara:b.code,linie});
    msg('OK · '+p.cod+' · '+p.denumire+' · '+b.kg+' kg'+(l.kind==='burger'?' · '+l.gr+' g':''),1);draw();}
  async function finish(){if(!scans.length||busy)return;const L=lines(),miss=L.filter(l=>!full(l,L));
    if(miss.length&&!confirm('Comanda nu este completă:\n'+miss.slice(0,6).map(l=>'• '+l.name+(lbl(l)?' '+lbl(l):'')+' — lipsesc '+(cnt(l)?f1(l.need-got(l,L))+' buc':f1(l.need-got(l,L))+' kg')).join('\n')+(miss.length>6?'\n…':'')+'\nContinuați și salvați?'))return;
    busy=true;$('fin').disabled=true;const rows=scans.map((s,i)=>({id:uid(i),data:date(),tip:'iesire',client:cust,cod_bara:s.cod_bara,produs:s.produs,kg:s.kg,utilizator:u.utilizator,sofer:dr,linie:s.linie}));
    try{await saveMany('Scanari',rows);SC.push(...rows);busy=false;if(sc)sc.stop();custs();}catch(e){busy=false;$('fin').disabled=false;msg(e.message,0);}}
  $('d').onchange=custs;$('fd').onchange=custs;$('f').oninput=custs;custs();}
