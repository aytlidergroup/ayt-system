// Admin › Tranșare (configurare): animal → tăieturi → prețuri, într-o structură arborescentă, cu formulare în ferestre.
import{list,save,del}from'../js/api.js';
import{formular,nextId,modal}from'../js/ui.js';
import{nrm}from'../js/cautare.js';
import{today}from'../js/utile.js';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dstr=v=>String(v||'').slice(0,10);
export async function render(el,u){
  let CT,CU,PR,AR;
  const load=async()=>{[CT,CU,PR,AR]=(await Promise.all(['TransariCategorii','TransariTaieturi','TransariPreturi','Articole'].map(list))).map(x=>x.rows);};
  try{await load();}catch(e){el.innerHTML='<p class="err"></p>';el.querySelector('.err').textContent=e.message;return;}
  el.innerHTML='<h2>Tranșare — configurare</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="q" placeholder="animal sau tăietură…"></label><button class="btn p" id="na" type="button">+ Animal</button></div><p class="mut">Alegeți un animal ca să îi vedeți tăieturile. Prețul unei tăieturi se pune aici: <b>gol</b> = se calculează automat din restul costului; <b>0</b> = fără valoare (ex. oase). În secțiunea Tranșare datele se văd doar pentru consultare.</p><div id="ar"></div></div>';
  const $=i=>el.querySelector('#'+i),open=new Set(),Am={};
  const reia=async()=>{await load();AR.forEach(a=>Am[a.id]=a);draw();};AR.forEach(a=>Am[a.id]=a);
  const animale=()=>AR.filter(a=>a.activ!=='Inactiv'&&(a.tip_articol==='ANIMAL'||(a.mod_receptie&&a.mod_receptie!=='STANDARD')));
  const taieturi=()=>AR.filter(a=>a.activ!=='Inactiv'&&a.tip_articol!=='ANIMAL'&&!(a.mod_receptie&&a.mod_receptie!=='STANDARD'));
  const artEt=a=>a?(a.cod+' · '+a.denumire):'';
  const pret=(cat,cut)=>{let b=null;const t=today();PR.forEach(r=>{if(String(r.categorie)!==String(cat)||String(r.taietura)!==String(cut))return;const d=dstr(r.de_la);if(d<=t&&(!b||d>=b.d))b={d,p:r.pret};});return b;};
  const pTxt=b=>!b?'automat':(b.p===''||b.p==null?'automat':(+b.p===0?'0 (fără valoare)':(+b.p)+' lei/kg'))+' · din '+b.d;
  function draw(){const h=$('ar'),q=nrm($('q').value);h.innerHTML='';
    CT.slice().sort((a,b)=>(+a.ordine||0)-(+b.ordine||0)).forEach(c=>{
      const cuts=CU.filter(x=>String(x.categorie)===String(c.id)).sort((a,b)=>(+a.ordine||0)-(+b.ordine||0));
      if(q&&!nrm(c.denumire+' '+cuts.map(x=>x.denumire).join(' ')).includes(q))return;
      const card=document.createElement('div'),o=open.has(String(c.id))||!!q,art=Am[c.articol_id];card.className='ac-card';
      card.innerHTML='<div class="ac-h"><span>'+(o?'▾':'▸')+'</span><b></b><span class="tag"></span><button class="btn s" data-a="e" type="button">✎ Animal</button><button class="btn s p" data-a="c" type="button">+ Tăietură</button><button class="btn s d" data-a="d" type="button">✕</button></div><div class="ac-c"></div>';
      card.querySelector('b').textContent=c.denumire+'  ('+cuts.length+' tăieturi)';
      const tg=card.querySelector('.tag');tg.textContent=art?artEt(art):'neconectat la articol';tg.className='tag'+(art?' ok':'');
      const body=card.querySelector('.ac-c');body.hidden=!o;
      card.querySelector('.ac-h').onclick=e=>{if(e.target.closest('button'))return;if(open.has(String(c.id)))open.delete(String(c.id));else open.add(String(c.id));draw();};
      if(o){const t=document.createElement('table');t.className='tb';t.innerHTML='<thead><tr><th>Tăietură</th><th>Articol</th><th class="r">Ordine</th><th>Preț curent</th><th></th></tr></thead><tbody></tbody>';
        cuts.forEach(x=>{if(q&&!nrm(c.denumire+' '+x.denumire).includes(q)&&!nrm(c.denumire).includes(q))return;const tr=document.createElement('tr'),ar=Am[x.articol_id];tr.innerHTML='<td></td><td></td><td class="r"></td><td></td><td class="n" style="white-space:nowrap"><button class="btn s p" data-a="p" type="button">Preț</button> <button class="btn s" data-a="h" type="button">Istoric</button> <button class="btn s" data-a="e" type="button">✎</button> <button class="btn s d" data-a="d" type="button">✕</button></td>';const k=tr.children;
          k[0].textContent=x.denumire;k[1].textContent=ar?artEt(ar):'— neconectat —';if(!ar)k[1].style.color='#d98200';k[2].textContent=x.ordine;k[3].textContent=pTxt(pret(c.id,x.id));
          tr.querySelector('[data-a=p]').onclick=()=>fPret(c,x);tr.querySelector('[data-a=h]').onclick=()=>fIstoric(c,x);tr.querySelector('[data-a=e]').onclick=()=>fTai(c,x);
          tr.querySelector('[data-a=d]').onclick=async()=>{if(!confirm('Ștergeți tăietura „'+x.denumire+'”? (Datele introduse rămân în foaie, dar nu se mai afișează.)'))return;try{await del('TransariTaieturi',x.id);await reia();}catch(e){alert(e.message);}};
          t.tBodies[0].append(tr);});
        if(!t.tBodies[0].rows.length)t.tBodies[0].innerHTML='<tr><td colspan="5" class="mut">Nicio tăietură. Apăsați „+ Tăietură”.</td></tr>';body.append(t);}
      card.querySelector('[data-a=e]').onclick=()=>fAnimal(c);card.querySelector('[data-a=c]').onclick=()=>{open.add(String(c.id));fTai(c,null);};
      card.querySelector('[data-a=d]').onclick=async()=>{if(!confirm('Eliminați animalul „'+c.denumire+'”? (Datele rămân în foaie, dar nu se mai afișează.)'))return;try{await del('TransariCategorii',c.id);await reia();}catch(e){alert(e.message);}};
      h.append(card);});
    if(!h.children.length)h.innerHTML='<p class="mut">Niciun animal. Apăsați „+ Animal”.</p>';}
  function fAnimal(c){const nou=!c;formular({titlu:nou?'Animal nou':'Animal: '+c.denumire,valori:nou?{ordine:nextId(CT,'ordine')}:c,campuri:[
      {k:'denumire',label:'Denumire (ex. Manzat)',req:true},
      {k:'articol_id',label:'Articol animal din catalog',tip:'combo',items:animale().length?animale():AR,text:artEt,req:true,hint:'Se caută după cod sau nume. Animalele se definesc în Admin › Catalog › Articole.'},
      {k:'ordine',label:'Ordine',tip:'num'}],
    salveaza:async o=>{const row=nou?{id:nextId(CT),denumire:o.denumire,ordine:o.ordine||nextId(CT,'ordine'),articol_id:o.articol_id}:Object.assign({},c,{denumire:o.denumire,ordine:o.ordine,articol_id:o.articol_id});await save('TransariCategorii',row);if(nou)open.add(String(row.id));await reia();}});}
  function fTai(c,x){const nou=!x;formular({titlu:nou?'Tăietură nouă — '+c.denumire:'Tăietură: '+x.denumire,valori:nou?{ordine:nextId(CU.filter(y=>String(y.categorie)===String(c.id)),'ordine'),de_la:today()}:x,campuri:[
      {k:'articol_id',label:'Articol (tăietură din catalog)',tip:'combo',items:taieturi(),text:artEt,req:true,hint:'Se caută după cod sau nume.',onPick:(it,g)=>{if(!g.denumire.get())g.denumire.set(it.denumire);}},
      {k:'denumire',label:'Denumire afișată',req:true},{k:'ordine',label:'Ordine',tip:'num'}
      ].concat(nou?[{k:'pret',label:'Preț inițial lei/kg (opțional)',tip:'num',hint:'Gol = calculat automat · 0 = fără valoare'},{k:'de_la',label:'Valabil de la',tip:'date'}]:[]),
    salveaza:async o=>{const row=nou?{id:nextId(CU),categorie:c.id,denumire:o.denumire,ordine:o.ordine,articol_id:o.articol_id}:Object.assign({},x,{denumire:o.denumire,ordine:o.ordine,articol_id:o.articol_id});await save('TransariTaieturi',row);
      if(nou&&String(o.pret).trim()!==''){const d=o.de_la||today();await save('TransariPreturi',{id:c.id+'|'+row.id+'|'+d,categorie:c.id,taietura:row.id,pret:String(o.pret).replace(',','.'),de_la:d});}await reia();}});}
  function fPret(c,x){const b=pret(c.id,x.id);formular({titlu:'Preț — '+c.denumire+' › '+x.denumire,valori:{pret:b&&b.p!==''&&b.p!=null?b.p:'',de_la:today()},campuri:[
      {k:'pret',label:'Preț lei/kg',tip:'num',hint:'Gol = calculat automat din restul costului · 0 = fără valoare (ex. oase)'},{k:'de_la',label:'Valabil de la',tip:'date',req:true}],
    salveaza:async o=>{const p=String(o.pret).trim().replace(',','.');if(p!==''&&isNaN(+p))throw new Error('Prețul trebuie să fie număr.');await save('TransariPreturi',{id:c.id+'|'+x.id+'|'+o.de_la,categorie:c.id,taietura:x.id,pret:p,de_la:o.de_la});await reia();}});}
  function fIstoric(c,x){const w=modal('Istoric prețuri — '+x.denumire),rows=PR.filter(r=>String(r.categorie)===String(c.id)&&String(r.taietura)===String(x.id)).sort((a,b)=>dstr(b.de_la).localeCompare(dstr(a.de_la)));
    const t=document.createElement('table');t.className='tb';t.innerHTML='<thead><tr><th>Valabil de la</th><th class="r">Preț</th><th></th></tr></thead><tbody></tbody>';
    rows.forEach(r=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td class="r"></td><td class="n"><button class="x" type="button">✕</button></td>';tr.children[0].textContent=dstr(r.de_la);tr.children[1].textContent=r.pret===''||r.pret==null?'automat':r.pret;
      tr.querySelector('button').onclick=async()=>{if(!confirm('Ștergeți această modificare de preț?'))return;try{await del('TransariPreturi',r.id);tr.remove();await reia();}catch(e){w.err(e.message);}};t.tBodies[0].append(tr);});
    if(!rows.length)t.tBodies[0].innerHTML='<tr><td colspan="3" class="mut">Niciun preț setat (se calculează automat).</td></tr>';w.body.append(t);}
  $('q').oninput=draw;$('na').onclick=()=>fAnimal(null);draw();}
