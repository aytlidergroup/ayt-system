import{list,save}from'../js/api.js';
import{nd,today,uid}from'../js/utile.js';
import{combo,gaseste}from'../js/cautare.js';
export async function render(el){
  const[P,C,D,S,O,PC]=(await Promise.all(['Produse','Clienti','Soferi','DimensiuniDoner','Comenzi','ProduseClient'].map(list))).map(x=>x.rows);
  el.innerHTML='<h2>Comenzi</h2><div class="glass pnl"><div class="bar"><label>Data livrării<input type="date" id="d"></label><label class="gr">Șofer<div id="cd"></div></label><label class="gr">Client<div id="cc"></div></label></div><div class="bar mt"><label class="gr">Produs<div id="cp"></div></label><label id="szl">Dim. (kg)<select id="sz"></select></label><label>Cantitate<input id="q" type="number" inputmode="decimal" min="0" step="any" style="width:110px"></label><button class="btn p" id="add">Adaugă</button></div><div class="err" id="e"></div></div><div class="glass pnl mt"><div class="bar"><label class="gr">Căutare în comenzi<input id="f" placeholder="client, produs, șofer…"></label><span class="mut" id="n"></span></div><div class="sc mt"><table class="tb" id="t"></table></div></div>';
  const $=i=>el.querySelector('#'+i);let dr=null,cl=null,pr=null;
  $('d').value=today();$('sz').innerHTML=S.map(x=>`<option>${x.dimensiune}</option>`).join('');
  const typ=()=>{$('szl').style.display=pr&&String(pr.tip)==='doner'?'':'none';$('q').placeholder=!pr?'':String(pr.tip)==='doner'?'buc':String(pr.tip)==='kg'?'kg':'cutii';};
  const cp=combo($('cp'),{items:[],text:x=>x.denumire,placeholder:'Alegeți clientul întâi…',onPick:x=>{pr=x;typ();}});
  combo($('cd'),{items:D,text:x=>x.nume,placeholder:'Căutați șoferul…',onPick:x=>dr=x});
  combo($('cc'),{items:C,text:x=>x.denumire,placeholder:'Căutați clientul…',onPick:x=>{cl=x;pr=null;
    const ids=x?PC.filter(c=>c.client===x.denumire).map(c=>+c.produs):[],m=P.filter(p=>ids.includes(+p.cod));
    cp.setItems(m);typ();$('e').textContent=x&&!m.length?'Clientul nu are produse atribuite (Admin > Produse client).':'';}});
  function draw(){const rows=gaseste(O.filter(o=>nd(o.data)===$('d').value&&+o.cantitate>0).map(o=>({o,p:P.find(x=>+x.cod===+o.produs)||{}})),$('f').value,r=>[r.o.client,r.p.denumire,r.o.sofer].join(' '));
    $('n').textContent=rows.length+' linii';const t=$('t');
    t.innerHTML='<thead><tr><th>Client</th><th>Produs</th><th class="r">Cant.</th><th>Unit.</th><th>Șofer</th><th></th></tr></thead><tbody></tbody>';
    rows.forEach(({o,p})=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td class="r"></td><td></td><td></td><td class="ac"><button class="btn s d">Șterge</button></td>';const c=tr.children;
      c[0].textContent=o.client;c[1].textContent=p.denumire||o.produs;c[2].textContent=o.cantitate;c[3].textContent=o.unitate;c[4].textContent=o.sofer;
      tr.querySelector('button').onclick=async()=>{try{o.cantitate=0;await save('Comenzi',o);draw();}catch(e){alert(e.message);}};t.tBodies[0].append(tr);});}
  $('add').onclick=async()=>{$('e').textContent='';const q=+$('q').value;
    if(!dr||!cl||!pr||!(q>0)){$('e').textContent='Alegeți șoferul, clientul, produsul și introduceți cantitatea.';return;}
    const t=String(pr.tip),o={id:uid(),data:$('d').value,client:cl.denumire,sofer:dr.nume,produs:pr.cod,cantitate:q,unitate:t==='doner'?'doner '+$('sz').value:t==='kg'?'kg':'cutii'};
    try{await save('Comenzi',o);O.push(o);$('q').value='';draw();}catch(e){$('e').textContent=e.message;}};
  $('f').oninput=draw;$('d').onchange=draw;typ();draw();}
