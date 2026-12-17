import{list,save,del}from'../../js/api.js';
import{today}from'../../js/utile.js';
import{expr,arePlus,pretEfectiv,calcZi,recDin,repara}from'../../js/transari_calc.js';
import{add}from'../../js/saptamani.js';
const r2=v=>+(+v).toFixed(2),r1=v=>+(+v).toFixed(1);
export async function render(el,u){
  let CT,CU,PR,TR;
  try{[CT,CU,PR,TR]=(await Promise.all(['TransariCategorii','TransariTaieturi','TransariPreturi','Transari'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Tranșare</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  let fixed=0;try{fixed=await repara(TR,save,del,today());}catch(e){}
  el.innerHTML='<h2>Tranșare</h2><div class="glass pnl"><div class="bar"><label>Ziua<input type="date" id="d"></label><button class="btn s" id="pv">◀</button><button class="btn s" id="nx">▶</button><button class="btn s" id="td">Azi</button><span class="mut gr" id="stt"></span></div><div class="seg mt" id="tabs"></div></div><div class="glass pnl mt"><div class="sc"><table class="tb ed" id="t"></table></div><p class="mut">Scrieți numărul sau o sumă (ex. <b>70+57+65+80</b>) și apăsați Enter: se calculează în aceeași celulă și trece la rândul următor. Preț gol = calculat automat; 0 = fără valoare.</p></div>';
  const $=i=>el.querySelector('#'+i),cats=()=>CT.slice().sort((a,b)=>+a.ordine-+b.ordine||+a.id-+b.id),cuts=()=>CU.filter(c=>String(c.categorie)===String(cat)).sort((a,b)=>+a.ordine-+b.ordine||+a.id-+b.id);
  let cat=CT.length?String(cats()[0].id):null,date=today(),rec=recDin(null),CS=[],refs={},tm=null;$('d').value=date;
  const st=(t,bad)=>{$('stt').textContent=t;$('stt').style.color=bad?'var(--err)':'';};if(fixed)st('S-au reparat '+fixed+' înregistrări vechi.');
  const getVal=k=>k==='animale'||k==='kg'||k==='pa'?rec[k]:rec.t[k];
  const setVal=(k,v)=>{if(k==='animale'||k==='kg'||k==='pa')rec[k]=v==null?'':v;else if(v==null)delete rec.t[k];else rec.t[k]=v;};
  const show=(i,v,f)=>{i.value=v===''||v==null?'':v;i.dataset.v=i.value;if(f){i.dataset.f=f;i.title=f+' = '+v;}else{i.removeAttribute('data-f');i.title='';}};
  const persist=()=>{const c0=cat,d0=date,r0=rec;clearTimeout(tm);st('Se salvează…');tm=setTimeout(async()=>{const id=c0+'|'+d0,row={id,data:d0,categorie:c0,animale:r0.animale,kg:r0.kg,pret_animal:r0.pa,taieturi:JSON.stringify(r0.t),formule:JSON.stringify(r0.f)};
    try{await save('Transari',row);const ex=TR.find(r=>String(r.id)===id);if(ex)Object.assign(ex,row);else TR.push(row);st('Salvat ✓ ('+d0+')');}catch(e){st('Eroare: '+e.message,1);}},350);};
  function commit(i){const key=i.dataset.k,txt=i.value.trim(),old=getVal(key);if(i.dataset.f&&txt===i.dataset.f)return;
    if(txt===''){if(old===''||old==null)return;setVal(key,null);delete rec.f[key];show(i,'',null);}
    else{const v=expr(txt);if(Number.isNaN(v)){i.classList.add('bad');setTimeout(()=>i.classList.remove('bad'),700);show(i,old,rec.f[key]);return;}
      const f=arePlus(txt)?txt:null;if(v===old&&(rec.f[key]||null)===f){show(i,v,f);return;}setVal(key,v);if(f)rec.f[key]=f;else delete rec.f[key];show(i,v,f);}
    persist();paint();}
  function draw(){date=$('d').value||today();CS=cuts();rec=recDin(TR.find(r=>String(r.id)===cat+'|'+date));refs={cut:{}};const cn=(CT.find(c=>String(c.id)===cat)||{}).denumire||'',t=$('t');
    t.innerHTML='<thead><tr><th>'+cn+' · '+date+'</th><th class="r">Valoare</th><th class="r">% din kg intrat</th><th class="r">Preț lei/kg</th><th class="r">Valoare lei</th></tr></thead><tbody></tbody>';const b=t.tBodies[0];
    const inp=k=>{const i=document.createElement('input');i.dataset.k=k;i.inputMode='decimal';i.autocomplete='off';show(i,getVal(k),rec.f[k]);return i;},sp=()=>document.createElement('span');
    const R=(label,a,p,pr,v,cls)=>{const tr=document.createElement('tr');if(cls)tr.className=cls;tr.innerHTML='<td></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td>';tr.children[0].textContent=label;[a,p,pr,v].forEach((c,i)=>{if(c)tr.children[i+1].append(c);});b.append(tr);return tr;};
    R('Animale (nr.)',inp('animale'));R('Kg intrat',inp('kg'));refs.cost=sp();R('Preț animal (lei/kg) → cost',inp('pa'),null,null,refs.cost);
    const sec=document.createElement('tr');sec.className='sec';sec.innerHTML='<td colspan="5">Tăieturi (kg)</td>';b.append(sec);
    CS.forEach(c=>{const id=String(c.id),pc=sp(),pv=sp(),pi=document.createElement('input');pi.inputMode='decimal';pi.autocomplete='off';pi.style.width='84px';pi.dataset.p=id;const p0=pretEfectiv(PR,cat,id,date);pi.value=p0===null?'':p0;
      pi.onchange=async()=>{const v=pi.value.trim().replace(',','.');if(v!==''&&isNaN(+v)){pi.value=pretEfectiv(PR,cat,id,date)??'';return;}const idp=cat+'|'+id+'|'+date,row={id:idp,categorie:cat,taietura:id,pret:v,de_la:date};
        try{await save('TransariPreturi',row);const ex=PR.find(y=>String(y.id)===idp);if(ex)Object.assign(ex,row);else PR.push(row);paint();st('Preț salvat ✓ (valabil de la '+date+')');}catch(e){st(e.message,1);}};
      refs.cut[id]={pct:pc,val:pv,pr:pi};R(c.denumire,inp(id),pc,pi,pv);});
    const F=()=>sp();refs.fire=F();refs.firep=F();refs.oc=F();refs.rand=F();refs.tv=F();refs.pauto=F();
    R('Fire (kg)',refs.fire,null,null,null,'fire');R('Fire %',refs.firep,null,null,null,'calc');R('TOTAL tăiat (kg)',refs.oc,null,null,refs.tv,'fire');R('Randament %',refs.rand,null,null,null,'calc');R('Preț calculat automat (lei/kg)',refs.pauto,null,null,null,'calc');
    paint();}
  function paint(){const c=calcZi(CS,rec,id=>pretEfectiv(PR,cat,id,date)),x=v=>v===null||v===undefined||(typeof v==='number'&&!isFinite(v))?'':v;
    refs.cost.textContent=c.cost?r2(c.cost):'';
    CS.forEach(q=>{const id=String(q.id),r=refs.cut[id];r.pct.textContent=c.kg&&c.k[id]?r1(c.k[id]/c.kg*100):'';r.val.textContent=c.val[id]?r2(c.val[id]):'';r.pr.placeholder=c.auto[id]?(c.pAuto===null?'auto':'auto '+r2(c.pAuto)):'';r.pr.classList.toggle('auto',!!c.auto[id]);});
    refs.fire.textContent=c.kg?r2(c.fire):'';refs.fire.className=c.kg&&c.fire<0?'neg':'';refs.firep.textContent=c.kg?r1(c.fire/c.kg*100):'';refs.oc.textContent=c.oc?r2(c.oc):'';refs.rand.textContent=c.kg?r1(c.oc/c.kg*100):'';refs.tv.textContent=c.tv?r2(c.tv):'';refs.pauto.textContent=x(c.pAuto===null?'':r2(c.pAuto));}
  $('t').addEventListener('change',e=>{if(e.target.matches&&e.target.matches('input[data-k]'))commit(e.target);});
  $('t').addEventListener('focusin',e=>{const i=e.target;if(i.matches&&i.matches('input[data-k]')){if(i.dataset.f)i.value=i.dataset.f;i.select();}});
  $('t').addEventListener('focusout',e=>{const i=e.target;if(i.matches&&i.matches('input[data-k]')&&i.dataset.f&&i.value===i.dataset.f)i.value=i.dataset.v;});
  function tabs(){const t=$('tabs');t.innerHTML='';cats().forEach(c=>{const b=document.createElement('button');b.className='btn'+(String(c.id)===cat?' on':'');b.textContent=c.denumire;b.onclick=()=>{cat=String(c.id);tabs();draw();};t.append(b);});}
  const go=d=>{$('d').value=d;draw();};
  $('d').onchange=()=>draw();$('pv').onclick=()=>go(add($('d').value||today(),-1));$('nx').onclick=()=>go(add($('d').value||today(),1));$('td').onclick=()=>go(today());
  tabs();if(cat)draw();else $('t').innerHTML='<tbody><tr><td class="mut">Nicio categorie. Adăugați una în Tabel lunar › ⚙ Setări.</td></tr></tbody>';}
