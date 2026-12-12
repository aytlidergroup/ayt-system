import{list,save,del}from'../js/api.js';
const S={Produse:'Produse',Clienti:'Clienți',ProduseClient:'Produse client',Soferi:'Șoferi',DimensiuniDoner:'Dimensiuni döner',Retete:'Rețete',Utilizatori:'Utilizatori'};
const L={cod:'Cod',denumire:'Denumire',tip:'Tip (cutie / kg / doner)',kg_unitate:'Kg / unitate',id:'ID',sofer:'Șofer',nume:'Nume',dimensiune:'Dimensiune (kg)',min:'Min kg',max:'Max kg',produs:'Produs',ingredient:'Ingredient',cantitate_unitate:'Cantitate / unitate',utilizator:'Utilizator',parola:'Parolă',rol:'Rol (admin / user)',pagini:'Pagini permise (ex: iesire,facturi sau *)',scriere:'Scriere permisă în (ex: Scanari,Comenzi)'};
export async function render(el){
  el.innerHTML='<h2>Administrare</h2><div class="seg" id="t"></div><div id="b"></div>';
  const t=el.querySelector('#t'),b=el.querySelector('#b');
  for(const[k,v]of Object.entries(S)){const x=document.createElement('button');x.className='btn';x.textContent=v;x.dataset.k=k;x.onclick=()=>show(k);t.append(x);}
  async function show(s){t.querySelectorAll('.btn').forEach(x=>x.classList.toggle('on',x.dataset.k===s));b.textContent='…';if(s==='ProduseClient')return showPC();
    let d;try{d=await list(s);}catch(e){b.innerHTML='<p class="err"></p>';b.firstChild.textContent=e.message;return;}
    const g=document.createElement('div');g.className='cards';
    const card=(r,isNew)=>{const c=document.createElement('div');c.className='card glass';
      d.headers.forEach((h,i)=>{const lb=document.createElement('label'),inp=document.createElement('input');lb.append(L[h]||h,inp);inp.value=r[h]??'';inp.dataset.h=h;if(i===0&&!isNew)inp.readOnly=true;c.append(lb);});
      const rw=document.createElement('div'),sv=document.createElement('button'),dl=document.createElement('button');rw.className='row';
      sv.className='btn p';sv.textContent='Salvează';dl.className='btn d';dl.textContent='Șterge';
      sv.onclick=async()=>{const o={};c.querySelectorAll('input').forEach(i=>o[i.dataset.h]=i.value);try{await save(s,o);sv.textContent='Salvat ✓';c.querySelector('input').readOnly=true;}catch(e){alert(e.message);}};
      dl.onclick=async()=>{if(!confirm('Sigur ștergeți?'))return;try{await del(s,c.querySelector('input').value);c.remove();}catch(e){alert(e.message);}};
      rw.append(sv,dl);c.append(rw);g.append(c);};
    d.rows.forEach(r=>card(r,false));
    const ad=document.createElement('button');ad.className='btn p';ad.textContent='+ Adaugă';ad.style.marginBottom='12px';ad.onclick=()=>{card({},true);g.lastChild.scrollIntoView({block:'center'});};
    b.textContent='';b.append(ad,g);}
  async function showPC(){
    const[C,P,PC]=(await Promise.all(['Clienti','Produse','ProduseClient'].map(list))).map(x=>x.rows);
    b.innerHTML='<div class="card glass"><label>Client<select id="pcc"></select></label><div id="pcl" class="card" style="padding:0"></div></div>';
    const sel=b.querySelector('#pcc'),box=b.querySelector('#pcl');
    sel.innerHTML=C.map(x=>`<option>${x.denumire}</option>`).join('');
    const draw=()=>{box.textContent='';P.forEach(p=>{const id=sel.value+'|'+p.cod,lb=document.createElement('label'),cb=document.createElement('input');
      lb.style.cssText='display:flex;gap:10px;align-items:center;font-size:15px;color:inherit';cb.type='checkbox';cb.style.cssText='width:22px;height:22px;flex:none;padding:0';cb.checked=PC.some(x=>x.id===id);
      cb.onchange=async()=>{cb.disabled=true;try{if(cb.checked){const r={id,client:sel.value,produs:p.cod};await save('ProduseClient',r);PC.push(r);}else{await del('ProduseClient',id);const i=PC.findIndex(x=>x.id===id);if(i>=0)PC.splice(i,1);}}catch(e){alert(e.message);cb.checked=!cb.checked;}cb.disabled=false;};
      lb.append(cb,p.denumire);box.append(lb);});};
    sel.onchange=draw;draw();}
  show('Produse');}
