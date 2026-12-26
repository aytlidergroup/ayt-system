import{list,save,saveMany,del}from'../js/api.js';
import{nd,today,uid,eticheta,parseUnit,kgBurger,unitFor}from'../js/utile.js';
import{combo,gaseste}from'../js/cautare.js';
import{mutabil}from'../js/mutare.js';
export async function render(el,u){
  let P,C,D,S,SB,O,PC;
  try{[P,C,D,S,SB,O,PC]=(await Promise.all(['Produse','Clienti','Soferi','DimensiuniDoner','DimensiuniBurger','Comenzi','ProduseClient'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Comenzi</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  const $=i=>el.querySelector('#'+i),tp=p=>String(p.tip);let date=today();
  const ro=()=>date<today();   // zile trecute: doar vizualizare
  const OD=()=>O.filter(o=>nd(o.data)===date&&+o.cantitate>0),activi=()=>C.filter(x=>String(x.activ)!=='Inactiv');
  function lista(){
    el.innerHTML='<h2>Comenzi</h2><div class="glass pnl"><div class="bar"><label>Data livrării<input type="date" id="d"></label><label class="gr">Căutare client<input id="f" placeholder="Scrieți orice parte din nume…"></label><button class="btn p" id="nou">+ Client nou</button></div><p class="err" id="rn" hidden>Dată trecută — doar vizualizare (fără modificări sau adăugări).</p><div id="nw" class="mt" hidden></div></div><div id="lst"></div>';
    $('d').value=date;
    const sync=()=>{$('nou').hidden=ro();$('rn').hidden=!ro();};
    const draw=()=>{const g={};OD().forEach(o=>{const d=o.sofer||'(fără șofer)',m=g[d]=g[d]||{};(m[o.client]=m[o.client]||{n:o.client,s:o.sofer,l:0}).l++;});
      const lst=$('lst');lst.innerHTML='';let any=false;
      Object.keys(g).sort().forEach(d=>{const L=gaseste(Object.values(g[d]),$('f').value,x=>x.n+' '+d).sort((a,b)=>String(a.n).localeCompare(String(b.n)));if(!L.length)return;any=true;
        const p=document.createElement('div');p.className='glass pnl mt';p.dataset.mid='d:'+d;p.innerHTML='<div class="hd"><b></b><span class="mut"></span></div><div class="sc"><table class="tb"></table></div>';
        p.querySelector('b').textContent='Șofer: '+(String(d).toLowerCase()==='null'?'null (nealocat / ridicare client)':d);p.querySelector('.mut').textContent=L.length+' clienți';
        const t=p.querySelector('table');t.innerHTML='<thead><tr><th>Client</th><th class="r" data-s>Produse</th></tr></thead><tbody></tbody>';
        L.forEach(x=>{const tr=document.createElement('tr');tr.className='clk';tr.innerHTML='<td></td><td class="r"></td>';tr.children[0].textContent=x.n;tr.children[1].textContent=x.l;tr.onclick=()=>detaliu(x.n,x.s||'');t.tBodies[0].append(tr);});lst.append(p);});
      if(!any)lst.innerHTML='<div class="glass pnl mt"><span class="mut">Nicio comandă la data aleasă.</span></div>';
      mutabil([lst],{key:'comenzi-sofer'});};
    $('d').onchange=()=>{date=$('d').value||today();sync();$('nw').hidden=true;draw();};$('f').oninput=draw;
    $('nou').onclick=()=>{if(ro())return;const w=$('nw');w.hidden=false;w.innerHTML='<div class="bar"><label class="gr">Client<div id="nc"></div></label><label class="gr">Șofer<div id="nd"></div></label><label class="chk"><span>Include inactivi</span><input type="checkbox" id="ia"></label><button class="btn p" id="go">Continuă</button></div><div class="err" id="ne"></div>';
      let cl=null,dr=null;const cc=combo($('nc'),{items:activi(),text:x=>x.denumire,placeholder:'Căutați clientul…',onPick:x=>cl=x});
      combo($('nd'),{items:D,text:x=>x.nume,placeholder:'Căutați șoferul…',onPick:x=>dr=x});
      $('ia').onchange=()=>{cl=null;cc.setItems($('ia').checked?C:activi());};
      $('go').onclick=()=>{if(!cl||!dr){$('ne').textContent='Alegeți clientul și șoferul.';return;}detaliu(cl.denumire,dr.nume);};};
    sync();draw();}
  function detaliu(cn,drv){const R=ro();
    el.innerHTML='<h2>Comenzi</h2><div class="glass pnl"><div class="bar"><b class="gr" id="cn"></b><button class="btn s" id="bk">← Înapoi</button></div>'+(R?'<p class="err">Dată trecută — doar vizualizare (fără modificări sau adăugări).</p>':'<div class="bar mt"><label class="gr">Șofer<div id="dd"></div></label></div><p class="mut" id="pi" style="margin:6px 2px 0"></p><div class="bar mt"><label class="gr">Produs<div id="cp"></div></label><label id="szl">Dim. (kg)<select id="sz"></select></label><label id="grl">Gramaj (g)<select id="gr"></select></label><label id="mdl">Mod<select id="mod"><option value="buc">buc</option><option value="kg">kg</option></select></label><label>Cantitate<input id="q" type="number" inputmode="decimal" min="0" step="any" style="width:110px"></label><button class="btn p" id="add">Adaugă</button></div><div class="err" id="e"></div>')+'</div><div class="glass pnl mt"><div class="sc"><table class="tb ed" id="t"></table></div></div>';
    $('cn').textContent=cn+' · '+date+(drv?' · Șofer: '+drv:'');$('bk').onclick=lista;
    const L=()=>O.filter(o=>nd(o.data)===date&&o.client===cn&&+o.cantitate>0);let pr=null;
    function draw(){const t=$('t');t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Produs</th><th>Dim. / Gramaj</th><th>Cant.</th><th>Unit.</th><th class="r" data-s>≈ kg</th>'+(R?'':'<th class="n"></th>')+'</tr></thead><tbody></tbody>';
      const l=L();if(!l.length)t.tBodies[0].innerHTML='<tr><td colspan="8" class="mut">Nicio linie.</td></tr>';
      l.forEach((o,i)=>{const p=P.find(x=>+x.cod===+o.produs)||{},x=parseUnit(o.unitate),tr=document.createElement('tr');
        tr.innerHTML='<td class="n"></td><td></td><td></td><td></td><td>'+(R?'':'<input type="number" min="0" step="any" style="width:90px">')+'</td><td></td><td class="r"></td>'+(R?'':'<td class="n"><button class="x" title="Șterge">✕</button></td>');const c=tr.children;
        c[0].textContent=i+1;c[1].textContent=o.produs;c[2].textContent=(p.denumire||'')+(o.portal?' 🌐':'');c[3].textContent=x.k==='doner'?x.sz+' kg':x.k==='burger'?x.g+' g':'';
        c[5].textContent=x.k==='doner'?'buc':x.k==='burger'?x.m:o.unitate;c[6].textContent=x.k==='burger'?+kgBurger(o).toFixed(2):x.k==='doner'?+(+o.cantitate*+x.sz).toFixed(2):x.k==='kg'?+(+o.cantitate).toFixed(2):'';
        if(R)c[4].textContent=o.cantitate;else{c[4].firstChild.value=o.cantitate;
          c[4].firstChild.onchange=async e=>{const q=+e.target.value;if(!(q>0)){e.target.value=o.cantitate;return;}try{o.cantitate=q;await save('Comenzi',o);draw();}catch(x2){$('e').textContent=x2.message;}};
          c[7].firstChild.onclick=async()=>{try{await del('Comenzi',o.id);O.splice(O.indexOf(o),1);draw();}catch(x2){$('e').textContent=x2.message;}};}
        t.tBodies[0].append(tr);});}
    if(R){draw();return;}
    $('sz').innerHTML=S.map(x=>'<option>'+x.dimensiune+'</option>').join('');$('gr').innerHTML=SB.map(x=>'<option>'+x.gramaj+'</option>').join('');
    const typ=()=>{const t=pr?tp(pr):'';$('szl').style.display=t==='doner'?'':'none';$('grl').style.display=t==='burger'?'':'none';$('mdl').style.display=t==='burger'?'':'none';
      $('q').placeholder=!pr?'':t==='doner'?'buc':t==='burger'?$('mod').value:t==='kg'?'kg':'cutii';};
    const ids=PC.filter(x=>x.client===cn).map(x=>+x.produs),mine=P.filter(p=>ids.includes(+p.cod));
    combo($('cp'),{items:mine,text:eticheta,placeholder:mine.length?'Căutați produsul (cod sau nume)…':'Clientul nu are produse atribuite',onPick:x=>{pr=x;typ();}});
    if(!mine.length)$('e').textContent='Clientul nu are produse atribuite (Admin > Produse client).';
    const dc=combo($('dd'),{items:D,text:x=>x.nume,placeholder:'Alegeți șoferul…',onPick:async x=>{if(!x||x.nume===drv)return;drv=x.nume;const l=L();l.forEach(o=>o.sofer=drv);if(l.length)try{await saveMany('Comenzi',l);}catch(e){$('e').textContent=e.message;}info();}});
    const d0=D.find(x=>x.nume===drv);if(d0)dc.set(d0);
    const info=()=>{const pi=$('pi');if(!pi)return;const dp=L().some(o=>o.portal);pi.textContent=!dp?'':(drv&&String(drv).toLowerCase()!=='null')?'🔒 Comandă din portal — blocată pentru client (șofer ales). Dacă mai vrea ceva, trimite o comandă nouă.':'🌐 Comandă din portal — clientul o poate modifica până alegeți un șofer (altul decât „null”).';};info();
    $('mod').onchange=typ;
    $('add').onclick=async()=>{$('e').textContent='';const q=+$('q').value;if(!pr||!(q>0)){$('e').textContent='Alegeți produsul și introduceți cantitatea.';return;}
      const un=unitFor(pr,$('sz').value,$('gr').value,$('mod').value),ex=L().find(o=>+o.produs===+pr.cod&&o.unitate===un);   // același produs + aceeași unitate = se adună
      const o=ex||{id:uid(),data:date,client:cn,sofer:drv,produs:pr.cod,cantitate:0,unitate:un};o.cantitate=(+o.cantitate||0)+q;
      try{await save('Comenzi',o);if(!ex)O.push(o);$('q').value='';draw();}catch(e){$('e').textContent=e.message;}};
    typ();draw();}
  lista();}
