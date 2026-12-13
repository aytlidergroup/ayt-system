import{list,save,saveMany,del}from'../js/api.js';
import{nd,today,uid,eticheta}from'../js/utile.js';
import{combo,gaseste}from'../js/cautare.js';
export async function render(el,u){
  const[P,C,D,S,O,PC]=(await Promise.all(['Produse','Clienti','Soferi','DimensiuniDoner','Comenzi','ProduseClient'].map(list))).map(x=>x.rows);
  const $=i=>el.querySelector('#'+i),tp=p=>String(p.tip),date0=today();let date=date0;
  const OD=()=>O.filter(o=>nd(o.data)===date&&+o.cantitate>0),activi=()=>C.filter(x=>String(x.activ)!=='Inactiv');
  function lista(){
    el.innerHTML='<h2>Comenzi</h2><div class="glass pnl"><div class="bar"><label>Data livrării<input type="date" id="d"></label><label class="gr">Căutare client<input id="f" placeholder="Scrieți orice parte din nume…"></label><button class="btn p" id="nou">+ Client nou</button></div><div id="nw" class="mt" hidden></div></div><div class="glass pnl mt"><div class="sc"><table class="tb" id="t"></table></div></div>';
    $('d').value=date;
    const draw=()=>{const g={};OD().forEach(o=>{(g[o.client]=g[o.client]||{n:o.client,s:o.sofer,l:0}).l++;});
      const L=gaseste(Object.values(g),$('f').value,x=>x.n+' '+x.s).sort((a,b)=>String(a.n).localeCompare(String(b.n))),t=$('t');
      t.innerHTML='<thead><tr><th>Client</th><th>Șofer</th><th class="r">Produse</th></tr></thead><tbody></tbody>';
      if(!L.length)t.tBodies[0].innerHTML='<tr><td colspan="3" class="mut">Nicio comandă la data aleasă.</td></tr>';
      L.forEach(x=>{const tr=document.createElement('tr');tr.className='clk';tr.innerHTML='<td></td><td></td><td class="r"></td>';const c=tr.children;c[0].textContent=x.n;c[1].textContent=x.s;c[2].textContent=x.l;tr.onclick=()=>detaliu(x.n,x.s);t.tBodies[0].append(tr);});};
    $('d').onchange=()=>{date=$('d').value;draw();};$('f').oninput=draw;
    $('nou').onclick=()=>{const w=$('nw');w.hidden=false;w.innerHTML='<div class="bar"><label class="gr">Client<div id="nc"></div></label><label class="gr">Șofer<div id="nd"></div></label><label class="chk"><span>Include inactivi</span><input type="checkbox" id="ia"></label><button class="btn p" id="go">Continuă</button></div><div class="err" id="ne"></div>';
      let cl=null,dr=null;const cc=combo($('nc'),{items:activi(),text:x=>x.denumire,placeholder:'Căutați clientul…',onPick:x=>cl=x});
      combo($('nd'),{items:D,text:x=>x.nume,placeholder:'Căutați șoferul…',onPick:x=>dr=x});
      $('ia').onchange=()=>{cl=null;cc.setItems($('ia').checked?C:activi());};
      $('go').onclick=()=>{if(!cl||!dr){$('ne').textContent='Alegeți clientul și șoferul.';return;}detaliu(cl.denumire,dr.nume);};};
    draw();}
  function detaliu(cn,drv){
    el.innerHTML='<h2>Comenzi</h2><div class="glass pnl"><div class="bar"><b class="gr" id="cn"></b><button class="btn s" id="bk">← Înapoi</button></div><div class="bar mt"><label class="gr">Șofer<div id="dd"></div></label></div><div class="bar mt"><label class="gr">Produs<div id="cp"></div></label><label id="szl">Dim. (kg)<select id="sz"></select></label><label>Cantitate<input id="q" type="number" inputmode="decimal" min="0" step="any" style="width:110px"></label><button class="btn p" id="add">Adaugă</button></div><div class="err" id="e"></div></div><div class="glass pnl mt"><div class="sc"><table class="tb ed" id="t"></table></div></div>';
    $('cn').textContent=cn+' · '+date;$('bk').onclick=lista;$('sz').innerHTML=S.map(x=>'<option>'+x.dimensiune+'</option>').join('');
    const L=()=>O.filter(o=>nd(o.data)===date&&o.client===cn&&+o.cantitate>0);let pr=null;
    const typ=()=>{$('szl').style.display=pr&&tp(pr)==='doner'?'':'none';$('q').placeholder=pr?(tp(pr)==='doner'?'buc':tp(pr)==='kg'?'kg':'cutii'):'';};
    const ids=PC.filter(x=>x.client===cn).map(x=>+x.produs),mine=P.filter(p=>ids.includes(+p.cod));
    combo($('cp'),{items:mine,text:eticheta,placeholder:mine.length?'Căutați produsul (cod sau nume)…':'Clientul nu are produse atribuite',onPick:x=>{pr=x;typ();}});
    if(!mine.length)$('e').textContent='Clientul nu are produse atribuite (Admin > Produse client).';
    const dc=combo($('dd'),{items:D,text:x=>x.nume,placeholder:'Alegeți șoferul…',onPick:async x=>{if(!x||x.nume===drv)return;drv=x.nume;const l=L();l.forEach(o=>o.sofer=drv);if(l.length)try{await saveMany('Comenzi',l);}catch(e){$('e').textContent=e.message;}}});
    const d0=D.find(x=>x.nume===drv);if(d0)dc.set(d0);
    function draw(){const t=$('t');t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Produs</th><th>Dim.</th><th>Cant.</th><th>Unit.</th><th class="n"></th></tr></thead><tbody></tbody>';
      const l=L();if(!l.length)t.tBodies[0].innerHTML='<tr><td colspan="7" class="mut">Nicio linie. Adăugați produse mai sus.</td></tr>';
      l.forEach((o,i)=>{const p=P.find(x=>+x.cod===+o.produs)||{},tr=document.createElement('tr');
        tr.innerHTML='<td class="n"></td><td></td><td></td><td></td><td><input type="number" min="0" step="any" style="width:90px"></td><td></td><td class="n"><button class="x" title="Șterge">✕</button></td>';const c=tr.children;
        c[0].textContent=i+1;c[1].textContent=o.produs;c[2].textContent=p.denumire||'';c[3].textContent=String(o.unitate).startsWith('doner')?String(o.unitate).split(' ')[1]+' kg':'';c[4].firstChild.value=o.cantitate;c[5].textContent=String(o.unitate).startsWith('doner')?'buc':o.unitate;
        c[4].firstChild.onchange=async e=>{const q=+e.target.value;if(!(q>0)){e.target.value=o.cantitate;return;}try{o.cantitate=q;await save('Comenzi',o);}catch(x){$('e').textContent=x.message;}};
        c[6].firstChild.onclick=async()=>{try{await del('Comenzi',o.id);O.splice(O.indexOf(o),1);draw();}catch(x){$('e').textContent=x.message;}};t.tBodies[0].append(tr);});}
    $('add').onclick=async()=>{$('e').textContent='';const q=+$('q').value;if(!pr||!(q>0)){$('e').textContent='Alegeți produsul și introduceți cantitatea.';return;}
      const t=tp(pr),un=t==='doner'?'doner '+$('sz').value:t==='kg'?'kg':'cutii',ex=L().find(o=>+o.produs===+pr.cod&&o.unitate===un);
      const o=ex||{id:uid(),data:date,client:cn,sofer:drv,produs:pr.cod,cantitate:0,unitate:un};o.cantitate=(+o.cantitate||0)+q;
      try{await save('Comenzi',o);if(!ex)O.push(o);$('q').value='';draw();}catch(e){$('e').textContent=e.message;}};
    typ();draw();}
  lista();}
