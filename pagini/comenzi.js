import{list,save}from'../js/api.js';
import{nd,today,uid}from'../js/utile.js';
export async function render(el){
  const[P,C,D,S,O,PC]=(await Promise.all(['Produse','Clienti','Soferi','DimensiuniDoner','Comenzi','ProduseClient'].map(list))).map(x=>x.rows);
  el.innerHTML='<h2>Comenzi</h2><div class="card glass"><label>Data livrării<input type="date" id="d"></label><label>Șofer<select id="dr"></select></label><label>Client<select id="c"></select></label></div><div class="card glass mt"><label>Produs<select id="p"></select></label><label id="szl">Dimensiune (kg)<select id="sz"></select></label><label>Cantitate<input id="q" type="number" inputmode="decimal" min="0" step="any"></label><button class="btn p" id="add">Adaugă în comandă</button><div class="err" id="e"></div></div><div class="card glass mt" id="l"></div>';
  const $=i=>el.querySelector('#'+i),opt=(a,f)=>a.map(f).join('');
  $('d').value=today();$('dr').innerHTML=opt(D,x=>`<option>${x.nume}</option>`);
  $('sz').innerHTML=opt(S,x=>`<option>${x.dimensiune}</option>`);
  const prod=()=>P.find(x=>+x.cod===+$('p').value)||{},isD=()=>String(prod().tip)==='doner';
  const fillP=()=>{const ids=PC.filter(x=>x.client===$('c').value).map(x=>+x.produs),m=P.filter(x=>ids.includes(+x.cod));
    $('p').innerHTML=opt(m,x=>`<option value="${x.cod}">${x.denumire}</option>`);$('add').disabled=!m.length;
    $('e').textContent=m.length?'':'Clientul nu are produse atribuite (Admin > Produse client).';};
  const cust=()=>{$('c').innerHTML=opt(C.filter(x=>x.sofer===$('dr').value),x=>`<option>${x.denumire}</option>`);fillP();typ();draw();};
  const typ=()=>{$('szl').style.display=isD()?'':'none';$('q').placeholder=isD()?'buc':String(prod().tip)==='kg'?'kg':'cutii';};
  function draw(){const L=O.filter(o=>nd(o.data)===$('d').value&&o.client===$('c').value&&+o.cantitate>0);
    $('l').innerHTML=L.length?'':'<span style="color:var(--m)">Nicio comandă pentru acest client.</span>';
    L.forEach(o=>{const p=P.find(x=>+x.cod===+o.produs)||{},r=document.createElement('div');r.className='ln';
      r.innerHTML='<div><b></b><small></small></div><button class="btn d">Șterge</button>';
      r.querySelector('b').textContent=p.denumire||o.produs;r.querySelector('small').textContent=o.cantitate+' '+o.unitate;
      r.querySelector('button').onclick=async()=>{try{o.cantitate=0;await save('Comenzi',o);draw();}catch(e){alert(e.message);}};$('l').append(r);});}
  $('add').onclick=async()=>{$('e').textContent='';const q=+$('q').value;
    if(!$('c').value||!(q>0)){$('e').textContent='Alegeți clientul și introduceți cantitatea.';return;}
    const t=String(prod().tip),o={id:uid(),data:$('d').value,client:$('c').value,sofer:$('dr').value,produs:$('p').value,cantitate:q,unitate:t==='doner'?'doner '+$('sz').value:t==='kg'?'kg':'cutii'};
    try{await save('Comenzi',o);O.push(o);$('q').value='';draw();}catch(e){$('e').textContent=e.message;}};
  $('dr').onchange=cust;$('c').onchange=()=>{fillP();typ();draw();};$('d').onchange=draw;$('p').onchange=typ;typ();cust();}
