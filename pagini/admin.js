import{list,save,del}from'../js/api.js';
import{combo,nrm}from'../js/cautare.js';
const T={Produse:'Produse',Clienti:'Clienți',ProduseClient:'Produse client',Soferi:'Șoferi',DimensiuniDoner:'Dimensiuni döner',Retete:'Rețete',Utilizatori:'Utilizatori'};
const L={cod:'Cod',denumire:'Denumire produs',tip:'Tip',kg_unitate:'Kg',id:'ID',sofer:'Șofer (nefolosit)',nume:'Nume',dimensiune:'Dim. (kg)',min:'Min kg',max:'Max kg',produs:'Produs',ingredient:'Ingredient',cantitate_unitate:'Cant./unit.',utilizator:'Utilizator',parola:'Parolă',rol:'Rol',pagini:'Pagini',scriere:'Scriere'};
const H={pagini:'iesire,facturi sau *',scriere:'Scanari,Comenzi'},SEL={tip:['cutie','kg','doner'],rol:['admin','user']};
export async function render(el,u,sub='Produse'){
  if(sub==='ProduseClient')return pc(el);
  el.innerHTML='<h2></h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="f" placeholder="Scrieți orice parte…"></label><button class="btn p" id="nw">+ Rând nou</button><span class="mut" id="n"></span></div><div class="sc mt"><table class="tb ed" id="tb"></table></div></div>';
  el.querySelector('h2').textContent=T[sub]||sub;
  let d;try{d=await list(sub);}catch(e){el.querySelector('.sc').innerHTML='<p class="err"></p>';el.querySelector('.err').textContent=e.message;return;}
  const tb=el.querySelector('#tb'),f=el.querySelector('#f');
  tb.innerHTML='<thead><tr><th class="n">#</th>'+d.headers.map(h=>'<th>'+(L[h]||h)+'</th>').join('')+'<th class="n"></th></tr></thead><tbody></tbody>';const body=tb.tBodies[0];
  const cell=(h,v,ro)=>{let i;if(SEL[h]){i=document.createElement('select');i.innerHTML='<option value=""></option>'+SEL[h].map(o=>'<option>'+o+'</option>').join('');}
    else{i=document.createElement('input');i.placeholder=H[h]||'';if(h==='denumire')i.style.minWidth='260px';}i.value=v??'';if(ro)i.readOnly=true;return i;};
  const num=()=>{const q=nrm(f.value).trim();let n=0;[...body.rows].forEach(tr=>{const hit=!q||nrm([...tr.querySelectorAll('input,select')].map(i=>i.value).join(' ')).includes(q);tr.hidden=!hit;if(hit){n++;tr.firstChild.textContent=n;}});el.querySelector('#n').textContent=n+' rânduri';};
  const row=(r,isNew)=>{const tr=document.createElement('tr'),ins=[];tr.innerHTML='<td class="n"></td>';
    d.headers.forEach((h,k)=>{const td=document.createElement('td'),i=cell(h,r[h],k===0&&!isNew);ins.push(i);td.append(i);tr.append(td);});
    const x=document.createElement('td');x.className='n';x.innerHTML='<button class="x" title="Șterge">✕</button>';tr.append(x);
    const flash=c=>{tr.classList.add(c);setTimeout(()=>tr.classList.remove(c),700);};
    ins.forEach(i=>i.onchange=async()=>{if(!String(ins[0].value).trim())return;const o={};ins.forEach((j,k)=>o[d.headers[k]]=j.value);
      try{await save(sub,o);ins[0].readOnly=true;flash('ok');}catch(e){flash('bad');alert(e.message);}});
    x.firstChild.onclick=async()=>{const key=ins[0].value;if(key&&!confirm('Sigur ștergeți?'))return;try{if(key)await del(sub,key);tr.remove();num();}catch(e){alert(e.message);}};
    return{tr,ins};};
  d.rows.forEach(r=>body.append(row(r,false).tr));num();f.oninput=num;
  el.querySelector('#nw').onclick=()=>{f.value='';num();const n=row({},true);body.prepend(n.tr);num();n.ins[0].focus();};}
async function pc(el){
  el.innerHTML='<h2>Produse client</h2><div class="glass pnl"><div class="bar"><label class="gr">Client<div id="pcc"></div></label><span class="mut" id="n"></span></div><div class="sc mt"><table class="tb ed" id="pt"></table></div></div>';
  let C,P,PC;try{[C,P,PC]=(await Promise.all(['Clienti','Produse','ProduseClient'].map(list))).map(x=>x.rows);}catch(e){el.querySelector('.sc').innerHTML='<p class="err"></p>';el.querySelector('.err').textContent=e.message;return;}
  let cl=null;const pt=el.querySelector('#pt');
  const draw=()=>{pt.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Produs</th><th class="n">✓</th></tr></thead><tbody></tbody>';el.querySelector('#n').textContent='';if(!cl)return;let a=0;
    P.forEach((p,k)=>{const id=cl.denumire+'|'+p.cod,tr=document.createElement('tr'),cb=document.createElement('input');cb.type='checkbox';cb.style.cssText='width:20px;height:20px;padding:0';cb.checked=PC.some(x=>x.id===id);if(cb.checked)a++;
      cb.onchange=async()=>{cb.disabled=true;try{if(cb.checked){const r={id,client:cl.denumire,produs:p.cod};await save('ProduseClient',r);PC.push(r);}else{await del('ProduseClient',id);const i=PC.findIndex(x=>x.id===id);if(i>=0)PC.splice(i,1);}}catch(e){alert(e.message);cb.checked=!cb.checked;}cb.disabled=false;};
      tr.innerHTML='<td class="n"></td><td></td><td></td><td class="n"></td>';tr.children[0].textContent=k+1;tr.children[1].textContent=p.cod;tr.children[2].textContent=p.denumire;tr.children[3].append(cb);pt.tBodies[0].append(tr);});
    el.querySelector('#n').textContent=a+' atribuite din '+P.length;};
  combo(el.querySelector('#pcc'),{items:C,text:x=>x.denumire,placeholder:'Căutați clientul…',onPick:x=>{cl=x;draw();}});draw();}
