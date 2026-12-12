import{list,save,del}from'../js/api.js';
import{combo,nrm}from'../js/cautare.js';
const S={Produse:'Produse',Clienti:'Clienți',ProduseClient:'Produse client',Soferi:'Șoferi',DimensiuniDoner:'Dimensiuni döner',Retete:'Rețete',Utilizatori:'Utilizatori'};
const L={cod:'Cod',denumire:'Denumire',tip:'Tip',kg_unitate:'Kg/unit.',id:'ID',sofer:'Șofer (nefolosit)',nume:'Nume',dimensiune:'Dim. (kg)',min:'Min kg',max:'Max kg',produs:'Produs',ingredient:'Ingredient',cantitate_unitate:'Cant./unit.',utilizator:'Utilizator',parola:'Parolă',rol:'Rol',pagini:'Pagini',scriere:'Scriere'};
const H={tip:'cutie / kg / doner',rol:'admin / user',pagini:'iesire,facturi sau *',scriere:'Scanari,Comenzi'};
export async function render(el){
  el.innerHTML='<h2>Administrare</h2><div class="seg" id="t"></div><div id="b"></div>';
  const t=el.querySelector('#t'),b=el.querySelector('#b');
  for(const[k,v]of Object.entries(S)){const x=document.createElement('button');x.className='btn s';x.textContent=v;x.dataset.k=k;x.onclick=()=>show(k);t.append(x);}
  async function show(s){t.querySelectorAll('.btn').forEach(x=>x.classList.toggle('on',x.dataset.k===s));b.textContent='…';if(s==='ProduseClient')return showPC();
    let d;try{d=await list(s);}catch(e){b.innerHTML='<p class="err"></p>';b.firstChild.textContent=e.message;return;}
    b.innerHTML='<div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="f" placeholder="Scrieți orice parte…"></label><button class="btn p" id="nw">+ Adaugă</button><span class="mut" id="n"></span></div><div class="sc mt"><table class="tb ed" id="tb"></table></div></div>';
    const tb=b.querySelector('#tb');tb.innerHTML='<thead><tr>'+d.headers.map(h=>`<th>${L[h]||h}</th>`).join('')+'<th></th></tr></thead><tbody></tbody>';const body=tb.tBodies[0];
    const row=(r,isNew)=>{const tr=document.createElement('tr');tr.innerHTML=d.headers.map(()=>'<td><input></td>').join('')+'<td class="ac"><button class="btn s p">Salvează</button> <button class="btn s d">Șterge</button></td>';
      const ins=[...tr.querySelectorAll('input')];ins.forEach((i,k)=>{i.value=r[d.headers[k]]??'';i.placeholder=H[d.headers[k]]||'';if(k===0&&!isNew)i.readOnly=true;});
      const[sv,dl]=tr.querySelectorAll('button');
      sv.onclick=async()=>{const o={};ins.forEach((i,k)=>o[d.headers[k]]=i.value);try{await save(s,o);sv.textContent='✓';ins[0].readOnly=true;}catch(e){alert(e.message);}};
      dl.onclick=async()=>{if(!confirm('Sigur ștergeți?'))return;try{await del(s,ins[0].value);tr.remove();cnt();}catch(e){alert(e.message);}};return tr;};
    const cnt=()=>{const q=nrm(b.querySelector('#f').value).trim();let n=0;[...body.rows].forEach(tr=>{const ok=!q||nrm([...tr.querySelectorAll('input')].map(i=>i.value).join(' ')).includes(q);tr.hidden=!ok;if(ok)n++;});b.querySelector('#n').textContent=n+' rânduri';};
    d.rows.forEach(r=>body.append(row(r,false)));cnt();b.querySelector('#f').oninput=cnt;
    b.querySelector('#nw').onclick=()=>{const tr=row({},true);body.prepend(tr);tr.querySelector('input').focus();};}
  async function showPC(){
    const[C,P,PC]=(await Promise.all(['Clienti','Produse','ProduseClient'].map(list))).map(x=>x.rows);let cl=null;
    b.innerHTML='<div class="glass pnl"><label class="mut">Client<div id="pcc"></div></label><div class="sc mt"><table class="tb" id="pt"></table></div></div>';
    const pt=b.querySelector('#pt');
    const draw=()=>{pt.innerHTML='<thead><tr><th>Produs</th><th>Cod</th><th>Atribuit</th></tr></thead><tbody></tbody>';if(!cl)return;
      P.forEach(p=>{const id=cl.denumire+'|'+p.cod,tr=document.createElement('tr'),cb=document.createElement('input');cb.type='checkbox';cb.style.cssText='width:22px;height:22px;padding:0';cb.checked=PC.some(x=>x.id===id);
        cb.onchange=async()=>{cb.disabled=true;try{if(cb.checked){const r={id,client:cl.denumire,produs:p.cod};await save('ProduseClient',r);PC.push(r);}else{await del('ProduseClient',id);const i=PC.findIndex(x=>x.id===id);if(i>=0)PC.splice(i,1);}}catch(e){alert(e.message);cb.checked=!cb.checked;}cb.disabled=false;};
        tr.innerHTML='<td></td><td></td><td></td>';tr.children[0].textContent=p.denumire;tr.children[1].textContent=p.cod;tr.children[2].append(cb);pt.tBodies[0].append(tr);});};
    combo(b.querySelector('#pcc'),{items:C,text:x=>x.denumire,placeholder:'Căutați clientul…',onPick:x=>{cl=x;draw();}});draw();}
  show('Produse');}
