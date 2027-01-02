import{list,save,del,call}from'../../js/api.js';
import{modal}from'../../js/ui.js';
import{today}from'../../js/utile.js';
import{expr,arePlus,pretEfectiv,calcZi,recDin,repara}from'../../js/transari_calc.js';
import{add}from'../../js/saptamani.js';
const r2=v=>+(+v).toFixed(2),r1=v=>+(+v).toFixed(1);
export async function render(el,u){
  let CT,CU,PR,TR,S=null,lastWarn=[];
  try{[CT,CU,PR,TR]=(await Promise.all(['TransariCategorii','TransariTaieturi','TransariPreturi','Transari'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Tranșare</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  try{S=await call('stocSumar');}catch(e){S=null;}
  let fixed=0;try{fixed=await repara(TR,save,del,today());}catch(e){}
  el.innerHTML='<h2>Tranșare</h2><div class="glass pnl"><div class="bar"><label>Ziua<input type="date" id="d"></label><button class="btn s" id="pv">◀</button><button class="btn s" id="nx">▶</button><button class="btn s" id="td">Azi</button><span class="mut gr" id="stt"></span></div><div class="seg mt" id="tabs"></div></div><div class="glass pnl mt" id="stk"></div><div class="glass pnl mt"><div class="sc"><table class="tb ed" id="t"></table></div><p class="mut">Scrieți numărul sau o sumă (ex. <b>70+57+65+80</b>) și apăsați Enter: se calculează în aceeași celulă și trece la rândul următor. Preț gol = calculat automat; 0 = fără valoare.</p></div>';
  const $=i=>el.querySelector('#'+i),cats=()=>CT.slice().sort((a,b)=>+a.ordine-+b.ordine||+a.id-+b.id),cuts=()=>CU.filter(c=>String(c.categorie)===String(cat)).sort((a,b)=>+a.ordine-+b.ordine||+a.id-+b.id);
  let cat=CT.length?String(cats()[0].id):null,date=today(),rec=recDin(null),CS=[],refs={},tm=null;$('d').value=date;
  const st=(t,bad)=>{$('stt').textContent=t;$('stt').style.color=bad?'var(--err)':'';};if(fixed)st('S-au reparat '+fixed+' înregistrări vechi.');
  const getVal=k=>k==='animale'||k==='kg'||k==='pa'?rec[k]:rec.t[k];
  const setVal=(k,v)=>{if(k==='animale'||k==='kg'||k==='pa')rec[k]=v==null?'':v;else if(v==null)delete rec.t[k];else rec.t[k]=v;};
  const show=(i,v,f)=>{i.value=v===''||v==null?'':v;i.dataset.v=i.value;if(f){i.dataset.f=f;i.title=f+' = '+v;}else{i.removeAttribute('data-f');i.title='';}};
  let pend=null;
  const persist=()=>{if(rec.stare==='final')return;const c0=cat,d0=date,r0=rec;clearTimeout(tm);st('Se salvează…');
    pend=async()=>{const id=c0+'|'+d0,ex0=TR.find(r=>String(r.id)===id)||{},row=Object.assign({},ex0,{id,data:d0,categorie:c0,animale:r0.animale,kg:r0.kg,pret_animal:r0.pa,taieturi:JSON.stringify(r0.t),formule:JSON.stringify(r0.f),depozit_sursa_id:r0.ds??ex0.depozit_sursa_id??'',depozit_dest_id:r0.dd??ex0.depozit_dest_id??'',depozite:JSON.stringify(r0.dp||{}),alocari:JSON.stringify(r0.al||[])});
      try{await save('Transari',row);const ex=TR.find(r=>String(r.id)===id);if(ex)Object.assign(ex,row);else TR.push(row);st('Salvat ✓ ('+d0+')');}catch(e){st('Eroare: '+e.message,1);}};
    tm=setTimeout(()=>{const f=pend;pend=null;if(f)f();},350);};
  const flush=async()=>{if(pend){clearTimeout(tm);const f=pend;pend=null;await f();}};
  function commit(i){const key=i.dataset.k,txt=i.value.trim(),old=getVal(key);if(i.dataset.f&&txt===i.dataset.f)return;
    if(txt===''){if(old===''||old==null)return;setVal(key,null);delete rec.f[key];show(i,'',null);}
    else{const v=expr(txt);if(Number.isNaN(v)){i.classList.add('bad');setTimeout(()=>i.classList.remove('bad'),700);show(i,old,rec.f[key]);return;}
      const f=arePlus(txt)?txt:null;if(v===old&&(rec.f[key]||null)===f){show(i,v,f);return;}setVal(key,v);if(f)rec.f[key]=f;else delete rec.f[key];show(i,v,f);}
    persist();paint();}
  function draw(){date=$('d').value||today();CS=cuts();const row0=TR.find(r=>String(r.id)===cat+'|'+date);rec=recDin(row0);rec.ds=row0?row0.depozit_sursa_id:'';rec.dd=row0?row0.depozit_dest_id:'';try{rec.dp=JSON.parse(row0&&row0.depozite||'{}');}catch(e){rec.dp={};}rec.stare=row0?String(row0.stare||'draft'):'draft';rec.row=row0||null;try{rec.al=JSON.parse(row0&&row0.alocari||'[]');}catch(e){rec.al=[];}refs={cut:{}};const cn=(CT.find(c=>String(c.id)===cat)||{}).denumire||'',t=$('t');
    t.innerHTML='<thead><tr><th>'+cn+' · '+date+'</th><th class="r">Valoare</th><th class="r">% din kg intrat</th><th class="r">Preț lei/kg</th><th class="r">Valoare lei</th><th>Depozit tăietură</th><th>Lot</th></tr></thead><tbody></tbody>';const b=t.tBodies[0];
    const inp=k=>{const i=document.createElement('input');i.dataset.k=k;i.inputMode='decimal';i.autocomplete='off';show(i,getVal(k),rec.f[k]);return i;},sp=()=>document.createElement('span');
    const R=(label,a,p,pr,v,cls)=>{const tr=document.createElement('tr');if(cls)tr.className=cls;tr.innerHTML='<td></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td></td><td></td>';tr.children[0].textContent=label;[a,p,pr,v].forEach((c,i)=>{if(c)tr.children[i+1].append(c);});b.append(tr);return tr;};
    R('Animale (nr.)',inp('animale'));R('Kg intrat',inp('kg'));refs.cost=sp();R('Preț animal (lei/kg) → cost',inp('pa'),null,null,refs.cost);
    const sec=document.createElement('tr');sec.className='sec';sec.innerHTML='<td colspan="7">Tăieturi (kg)</td>';b.append(sec);
    CS.forEach(c=>{const id=String(c.id),pc=sp(),pv=sp(),pi=document.createElement('input');pi.inputMode='decimal';pi.autocomplete='off';pi.style.width='84px';pi.dataset.p=id;pi.readOnly=true;pi.title='Prețul se modifică în Admin › Tranșare (configurare)';const p0=pretEfectiv(PR,cat,id,date);pi.value=p0===null?'':p0;
      pi.onchange=async()=>{const v=pi.value.trim().replace(',','.');if(v!==''&&isNaN(+v)){pi.value=pretEfectiv(PR,cat,id,date)??'';return;}const idp=cat+'|'+id+'|'+date,row={id:idp,categorie:cat,taietura:id,pret:v,de_la:date};
        try{await save('TransariPreturi',row);const ex=PR.find(y=>String(y.id)===idp);if(ex)Object.assign(ex,row);else PR.push(row);paint();st('Preț salvat ✓ (valabil de la '+date+')');}catch(e){st(e.message,1);}};
      refs.cut[id]={pct:pc,val:pv,pr:pi};const rw=R(c.denumire,inp(id),pc,pi,pv);
      if(S){const sl=document.createElement('select');sl.style.maxWidth='170px';sl.innerHTML='<option value="">(implicit)</option>'+S.depozite.filter(d=>d.activ!=='Inactiv').map(d=>'<option value="'+d.id+'">'+String(d.denumire).replace(/[<&]/g,' ')+'</option>').join('');sl.value=rec.dp[id]||'';sl.onchange=()=>{if(sl.value)rec.dp[id]=sl.value;else delete rec.dp[id];persist();};sl.disabled=rec.stare==='final';rw.children[5].append(sl);
        let ln={};try{ln=JSON.parse(rec.row&&rec.row.loturi||'{}');}catch(e){}const lt=ln[id]&&S.loturi.find(x=>String(x.id)===String(ln[id]));rw.children[6].textContent=lt?lt.cod_lot:'';if(!c.articol_id){rw.children[0].title='Neconectat la un articol (Admin › Tranșare: tăieturi)';rw.children[0].style.color='#d98200';}}});
    const F=()=>sp();refs.fire=F();refs.firep=F();refs.oc=F();refs.rand=F();refs.tv=F();refs.pauto=F();
    R('Fire (kg)',refs.fire,null,null,null,'fire');R('Fire %',refs.firep,null,null,null,'calc');R('TOTAL tăiat (kg)',refs.oc,null,null,refs.tv,'fire');R('Randament %',refs.rand,null,null,null,'calc');R('Preț calculat automat (lei/kg)',refs.pauto,null,null,null,'calc');
    panel();
    paint();}
  function paint(){const c=calcZi(CS,rec,id=>pretEfectiv(PR,cat,id,date)),x=v=>v===null||v===undefined||(typeof v==='number'&&!isFinite(v))?'':v;
    refs.cost.textContent=c.cost?r2(c.cost):'';
    CS.forEach(q=>{const id=String(q.id),r=refs.cut[id];r.pct.textContent=c.kg&&c.k[id]?r1(c.k[id]/c.kg*100):'';r.val.textContent=c.val[id]?r2(c.val[id]):'';r.pr.placeholder=c.auto[id]?(c.pAuto===null?'auto':'auto '+r2(c.pAuto)):'';r.pr.classList.toggle('auto',!!c.auto[id]);});
    refs.fire.textContent=c.kg?r2(c.fire):'';refs.fire.className=c.kg&&c.fire<0?'neg':'';refs.firep.textContent=c.kg?r1(c.fire/c.kg*100):'';refs.oc.textContent=c.oc?r2(c.oc):'';refs.rand.textContent=c.kg?r1(c.oc/c.kg*100):'';refs.tv.textContent=c.tv?r2(c.tv):'';refs.pauto.textContent=x(c.pAuto===null?'':r2(c.pAuto));}
  $('t').addEventListener('change',e=>{if(e.target.matches&&e.target.matches('input[data-k]'))commit(e.target);});
  $('t').addEventListener('focusin',e=>{const i=e.target;if(i.matches&&i.matches('input[data-k]')){if(i.dataset.f)i.value=i.dataset.f;i.select();}});
  $('t').addEventListener('focusout',e=>{const i=e.target;if(i.matches&&i.matches('input[data-k]')&&i.dataset.f&&i.value===i.dataset.f)i.value=i.dataset.v;});
  const esc=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function fefo(an,src){if(!S||!an)return[];return S.rows.filter(r=>String(r.articol_id)===String(an.id)&&String(r.depozit_id)===String(src)&&r.lot_id!==''&&(r.kg>0.0005||r.buc>0.0005)).map(r=>({r,l:S.loturi.find(x=>String(x.id)===String(r.lot_id))||{}})).sort((a,b)=>String(a.l.data_expirare||'9999').localeCompare(String(b.l.data_expirare||'9999'))||(+a.l.id||0)-(+b.l.id||0));}
  function panel(){const b=$('stk');if(!S){b.innerHTML='<span class="mut">Legătura cu stocul nu este disponibilă (actualizați Cod.gs și Stoc.gs, rulați migrareArticole(), apoi „New version”).</span>';return;}
    const ct=CT.find(c=>String(c.id)===cat)||{},an=S.articole.find(a=>String(a.id)===String(ct.articol_id)),fin=rec.stare==='final',deps=S.depozite.filter(d=>d.activ!=='Inactiv'),al=rec.al||[];
    b.innerHTML='<div class="hd"><b>Stoc și loturi</b><span class="tag"></span></div><div class="bar"><label>Depozit sursă (animale)<select id="ds"></select></label><label>Depozit implicit tăieturi<select id="dd"></select></label><button class="btn" id="pk" type="button">Alege animalele din stoc…</button><button class="btn p" id="go" type="button"></button></div><div id="alc" class="mt"></div><p class="mut" id="inf"></p><div id="wr"></div><div class="err" id="er"></div>';
    const q=i=>b.querySelector('#'+i),opt='<option value=""></option>'+deps.map(d=>'<option value="'+d.id+'">'+esc(d.denumire)+'</option>').join('');
    q('ds').innerHTML=opt;q('dd').innerHTML=opt;
    if(!rec.ds){const c=deps.find(d=>d.tip_depozit==='CARCASE')||deps[0];if(c&&!fin)rec.ds=String(c.id);}
    q('ds').value=rec.ds||'';q('dd').value=rec.dd||'';
    const tg=b.querySelector('.tag');tg.textContent=fin?'Înregistrat în stoc':'Provizoriu';tg.className='tag'+(fin?' ok':'');
    q('go').textContent=fin?'Redeschide':'Înregistrează în stoc';q('pk').hidden=fin;
    el.querySelectorAll('#t input[data-k]').forEach(i=>i.disabled=fin||(al.length>0&&(i.dataset.k==='animale'||i.dataset.k==='kg')));[q('ds'),q('dd')].forEach(x=>x.disabled=fin);
    const lotOf=id=>S.loturi.find(x=>String(x.id)===String(id))||{};let pk=0,pv=0,need=0;const nofac=[],inf=[];
    if(al.length){const t=document.createElement('table');t.className='tb';t.innerHTML='<thead><tr><th>Lot ales</th><th class="r">Animale</th><th class="r">Kg</th><th class="r">Preț lei/kg</th></tr></thead><tbody></tbody>';
      al.forEach(a=>{const l=lotOf(a.lot_id),p=+l.pret_kg>0?+l.pret_kg:0;if(p>0){pk+=+a.kg;pv+=a.kg*p;}else nofac.push(l.cod_lot);const tr=document.createElement('tr');tr.innerHTML='<td></td><td class="r"></td><td class="r"></td><td class="r"></td>';tr.children[0].textContent=(l.cod_lot||'?')+(l.lot_furnizor?' · '+l.lot_furnizor:'');tr.children[1].textContent=r2(a.buc);tr.children[2].textContent=r2(a.kg);tr.children[3].textContent=p>0?r2(p):'fără factură';if(!(p>0))tr.children[3].style.color='#d98200';t.tBodies[0].append(tr);});
      q('alc').append(t);}
    else if(!fin)q('alc').innerHTML='<span class="mut">Apăsați „Alege animalele din stoc…” ca să alegeți loturile, câte animale și câte kg. Dacă nu alegeți, se iau automat primele loturi care expiră (FEFO).</span>';
    const L=fefo(an,rec.ds),buc=L.reduce((s,o)=>s+o.r.buc,0),kg=L.reduce((s,o)=>s+o.r.kg,0);
    if(!an)inf.push('<span style="color:#d33">Categoria nu este legată de un articol de tip animal (Admin › Tranșare › configurare).</span>');
    else inf.push('Disponibil în depozitul sursă: <b>'+r2(buc)+' buc / '+r2(kg)+' kg</b>');
    if(!fin&&an&&(+rec.kg||0)>0){
      if(!al.length){need=+rec.kg||0;L.forEach(o=>{if(need<=0.0005)return;const t=Math.min(need,Math.max(0,o.r.kg));need-=t;const p=+o.l.pret_kg>0?+o.l.pret_kg:0;if(p>0){pk+=t;pv+=t*p;}else nofac.push(o.l.cod_lot);});}
      if(need>0.0005)inf.push('<span style="color:#d33">Stoc insuficient: lipsesc '+r2(need)+' kg (se va înregistra ieșire fără lot, stoc negativ).</span>');
      if(pk>0&&nofac.length===0){const pm=pv/pk;inf.push('Preț din factură: <b>'+r2(pm)+' lei/kg</b> (se aplică automat la înregistrare).');if(rec.pa===''||rec.pa==null){rec.pa=+pm.toFixed(3);const pi=el.querySelector('#t input[data-k="pa"]');if(pi)show(pi,rec.pa,null);persist();paint();}}
      else inf.push('<span style="color:#d98200">FĂRĂ FACTURĂ'+(nofac.length?' pentru lotul '+nofac.map(esc).join(', '):'')+': introduceți „Preț animal” manual dacă îl cunoașteți; când factura este confirmată în „Recepție marfă”, costul se recalculează automat.</span>');
      const lipsa=CS.filter(c=>(+rec.t[c.id]||0)>0&&!c.articol_id).map(c=>c.denumire);if(lipsa.length)inf.push('<span style="color:#d33">Tăieturi neconectate la articole: '+lipsa.map(esc).join(', ')+' (Admin › Tranșare › configurare).</span>');}
    if(fin&&rec.row)inf.push('Preț animal: <b>'+r2(rec.row.pret_animal)+' lei/kg</b> ('+({FACTURA:'din factură',PARTIAL:'parțial din factură',MANUAL:'manual — fără factură',FARA_FACTURA:'FĂRĂ FACTURĂ'}[rec.row.pret_sursa]||rec.row.pret_sursa||'')+') · cost total '+r2(rec.row.cost_total)+' lei');
    q('inf').innerHTML=inf.join('<br>');
    b.querySelector('#wr').innerHTML=lastWarn.map(w=>'<div style="color:#d98200;margin-top:4px">⚠ '+esc(w)+'</div>').join('');
    q('ds').onchange=()=>{rec.ds=q('ds').value;rec.al=[];persist();panel();};q('dd').onchange=()=>{rec.dd=q('dd').value;persist();};
    q('pk').onclick=()=>alege(an,ct);
    q('go').onclick=async()=>{q('er').textContent='';lastWarn=[];const id=cat+'|'+date;try{
        if(fin){await call('transareStorneaza',{id});}
        else{if(!rec.ds){q('er').textContent='Alegeți depozitul sursă.';return;}persist();await flush();if(!TR.find(r=>String(r.id)===id)){q('er').textContent='Introduceți datele zilei.';return;}const r=await call('transarePosteaza',{id});lastWarn=r.avertismente||[];}
        TR=(await list('Transari')).rows;S=await call('stocSumar');draw();}catch(e){q('er').textContent=e.message;}};}
  // fereastra de alegere a loturilor de animale
  async function alege(an,ct){if(!rec.ds){alert('Alegeți mai întâi depozitul sursă.');return;}if(!an){alert('Categoria nu este legată de un articol animal (Admin › Tranșare › configurare).');return;}
    let IA=[],FU=[];try{[IA,FU]=(await Promise.all(['IntrariAnimale','Furnizori'].map(list))).map(x=>x.rows);}catch(e){}
    const L=fefo(an,rec.ds),m=modal('Animale disponibile — '+(ct.denumire||''),{lat:true}),al=rec.al||[];
    const fn=l=>{const i=IA.find(x=>String(x.id)===String(l.sursa_id));return i?((FU.find(f=>String(f.id)===String(i.furnizor_id))||{}).nume||''):'';};
    m.body.innerHTML='<p class="mut">Alegeți din ce loturi se face tranșarea: câte animale și câți kg se scad din fiecare lot. Totalurile se trec automat în pagină.</p><div class="sc"><table class="tb"></table></div><div class="bar mt"><b id="tt"></b></div>';
    const t=m.body.querySelector('table');t.innerHTML='<thead><tr><th>Lot</th><th>Furnizor / nr.</th><th>Intrare</th><th>Expirare</th><th class="r">Disponibil buc</th><th class="r">Disponibil kg</th><th class="r">Preț lei/kg</th><th class="r">Animale</th><th class="r">Kg</th><th></th></tr></thead><tbody></tbody>';
    const rows=[];
    L.forEach(o=>{const l=o.l,s=al.find(a=>+a.lot_id===+l.id),tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td></td><td></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"><input inputmode="decimal" style="width:70px;text-align:right"></td><td class="r"><input inputmode="decimal" style="width:84px;text-align:right"></td><td><button class="btn s" type="button">Tot</button></td>';const c=tr.children;
      c[0].innerHTML='<b></b>';c[0].firstChild.textContent=l.cod_lot;c[1].textContent=[fn(l),l.lot_furnizor].filter(Boolean).join(' · ');c[2].textContent=l.data_creare||'';c[3].textContent=l.data_expirare||'';c[4].textContent=r2(o.r.buc);c[5].textContent=r2(o.r.kg);c[6].textContent=+l.pret_kg>0?r2(l.pret_kg):'fără factură';if(!(+l.pret_kg>0))c[6].style.color='#d98200';
      const ia=c[7].firstChild,ik=c[8].firstChild;ia.value=s?s.buc:'';ik.value=s?s.kg:'';
      ia.oninput=()=>{const n=+ia.value.replace(',','.')||0;if(n>0&&o.r.buc>0&&!ik.dataset.m){ik.value=r2(Math.min(o.r.kg,o.r.kg*n/o.r.buc));}tot();};ik.oninput=()=>{ik.dataset.m='1';tot();};
      c[9].firstChild.onclick=()=>{const fl=v=>Math.floor(v*1000+1e-9)/1000;ia.value=fl(o.r.buc);ik.value=fl(o.r.kg);ik.dataset.m='';tot();};
      rows.push({o,ia,ik});t.tBodies[0].append(tr);});
    if(!rows.length)t.tBodies[0].innerHTML='<tr><td colspan="10" class="mut">Nu există animale în depozitul sursă. Alegeți alt depozit sau înregistrați mai întâi intrarea animalelor.</td></tr>';
    const num=x=>+String(x.value).replace(',','.')||0,tot=()=>{const A=rows.reduce((s,r)=>s+num(r.ia),0),K=rows.reduce((s,r)=>s+num(r.ik),0);m.body.querySelector('#tt').textContent='Total ales: '+r2(A)+' animale · '+r2(K)+' kg';};tot();
    const ap=document.createElement('button');ap.className='btn p';ap.type='button';ap.textContent='Aplică alegerea';
    const gol=document.createElement('button');gol.className='btn';gol.type='button';gol.textContent='Șterge alegerea (FEFO automat)';
    m.foot.append(gol,ap);
    gol.onclick=async()=>{rec.al=[];persist();await flush();m.close();draw();};
    ap.onclick=async()=>{m.err('');const sel=[];for(const r of rows){const b=num(r.ia),k=num(r.ik);if(b<=0&&k<=0)continue;if(k<=0){m.err('Lotul '+r.o.l.cod_lot+': introduceți kg.');return;}if(k>r.o.r.kg+0.01||b>r.o.r.buc+0.01){m.err('Lotul '+r.o.l.cod_lot+': ați ales mai mult decât este disponibil.');return;}sel.push({lot_id:r.o.l.id,buc:+b.toFixed(3),kg:+k.toFixed(3)});}
      if(!sel.length){m.err('Alegeți cel puțin un lot (animale și kg).');return;}
      rec.al=sel;rec.animale=+sel.reduce((s,a)=>s+a.buc,0).toFixed(3);rec.kg=+sel.reduce((s,a)=>s+a.kg,0).toFixed(3);persist();await flush();m.close();draw();};}
  function tabs(){const t=$('tabs');t.innerHTML='';cats().forEach(c=>{const b=document.createElement('button');b.className='btn'+(String(c.id)===cat?' on':'');b.textContent=c.denumire;b.onclick=()=>{cat=String(c.id);tabs();draw();};t.append(b);});}
  const go=d=>{$('d').value=d;draw();};
  $('d').onchange=()=>draw();$('pv').onclick=()=>go(add($('d').value||today(),-1));$('nx').onclick=()=>go(add($('d').value||today(),1));$('td').onclick=()=>go(today());
  tabs();if(cat)draw();else $('t').innerHTML='<tbody><tr><td class="mut">Nicio categorie. Adăugați una în Tabel lunar › ⚙ Setări.</td></tr></tbody>';}
