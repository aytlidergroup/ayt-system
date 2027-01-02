import{list,save,saveMany,del}from'../../js/api.js';
import{today,nd}from'../../js/utile.js';
import{expr,arePlus,pretEfectiv,calcZi,recDin,agg,repara}from'../../js/transari_calc.js';
const ZS=['Dum','Lun','Mar','Mie','Joi','Vin','Sâm'],LUNI=['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie'];
const r2=v=>+(+v).toFixed(2),r1=v=>+(+v).toFixed(1),pad=n=>String(n).padStart(2,'0');
export async function render(el,u){
  let CT,CU,PR,TR;
  try{[CT,CU,PR,TR]=(await Promise.all(['TransariCategorii','TransariTaieturi','TransariPreturi','Transari'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Tabel lunar tranșare</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Tranșare</h2><div class="glass pnl"><div class="seg" id="tabs"></div><div class="bar"><label>An<select id="y"></select></label><label>Luna<select id="m"></select></label><button class="btn s" id="pv">◀</button><button class="btn s" id="nx">▶</button><label>Afișare<select id="md"><option value="kg">Kg (introducere)</option><option value="pct">% din kg intrat</option><option value="pret">Preț lei / kg</option><option value="val">Valoare (lei)</option></select></label><button class="btn" id="st">⚙ Setări</button><span class="mut gr" id="stt"></span></div><p class="mut">Scrieți numărul sau o sumă (ex. <b>70+57+65+80</b>) și apăsați Enter: se calculează în aceeași celulă și trece la rândul următor. Prețul gol = calculat automat; 0 = fără valoare.</p></div><div class="glass pnl mt"><div class="sc"><table class="tb ed gd" id="t"></table></div></div><div id="set" class="glass pnl mt" hidden></div>';
  try{await repara(TR,save,del,today());}catch(e){}
  const $=i=>el.querySelector('#'+i),now=new Date();let Y=now.getFullYear(),Mo=now.getMonth()+1,cat=null,mode='kg',RC={},DAYS=[],CS=[],C={},T={},paints=[];const tm={};
  const cats=()=>CT.slice().sort((a,b)=>+a.ordine-+b.ordine||+a.id-+b.id),cuts=()=>CU.filter(c=>String(c.categorie)===String(cat)).sort((a,b)=>+a.ordine-+b.ordine||+a.id-+b.id);
  const dIso=d=>Y+'-'+pad(Mo)+'-'+pad(d),nz=()=>new Date(Y,Mo,0).getDate(),st=(t,bad)=>{$('stt').textContent=t;$('stt').style.color=bad?'var(--err)':'';};
  if(CT.length)cat=String(cats()[0].id);
  const persist=day=>{const c0=cat,rec=RC[day],dd=dIso(day);clearTimeout(tm[day]);tm[day]=setTimeout(async()=>{const id=c0+'|'+dd,row={id,data:dd,categorie:c0,animale:rec.animale,kg:rec.kg,pret_animal:rec.pa,taieturi:JSON.stringify(rec.t),formule:JSON.stringify(rec.f)};
    try{await save('Transari',row);const ex=TR.find(r=>String(r.id)===id);if(ex)Object.assign(ex,row);else TR.push(row);st('Salvat ✓');}catch(e){st('Eroare: '+e.message,1);}},350);st('Se salvează…');};
  const setVal=(rec,k,v)=>{if(k==='animale'||k==='kg'||k==='pa')rec[k]=v==null?'':v;else if(v==null)delete rec.t[k];else rec.t[k]=v;};
  const getVal=(rec,k)=>k==='animale'||k==='kg'||k==='pa'?rec[k]:rec.t[k];
  const show=(i,v,f)=>{i.value=v===''||v==null?'':v;i.dataset.v=i.value;if(f){i.dataset.f=f;i.title=f+' = '+v;}else{i.removeAttribute('data-f');i.title='';}};
  function commit(i){const day=i.dataset.d,key=i.dataset.k,rec=RC[day],txt=i.value.trim(),old=getVal(rec,key);
    if(i.dataset.f&&txt===i.dataset.f)return;
    if(txt===''){if(old===''||old==null)return;setVal(rec,key,null);delete rec.f[key];show(i,'',null);}
    else{const v=expr(txt);if(Number.isNaN(v)){i.classList.add('bad');setTimeout(()=>i.classList.remove('bad'),700);show(i,old,rec.f[key]);return;}
      const f=arePlus(txt)?txt:null;if(v===old&&(rec.f[key]||null)===f){show(i,v,f);return;}setVal(rec,key,v);if(f)rec.f[key]=f;else delete rec.f[key];show(i,v,f);}
    persist(day);paint();}
  function paint(){C={};DAYS.forEach(d=>C[d]=calcZi(CS,RC[d],id=>pretEfectiv(PR,cat,id,dIso(d))));T=agg(DAYS.map(d=>C[d]),CS);paints.forEach(f=>f());}
  function draw(){const n=nz(),cs=cuts();DAYS=[...Array(n)].map((_,i)=>i+1);CS=cs;RC={};paints=[];
    DAYS.forEach(d=>{const r=TR.find(x=>String(x.id)===cat+'|'+dIso(d));RC[d]=recDin(r);});
    const t=$('t'),cn=(CT.find(c=>String(c.id)===cat)||{}).denumire||'';let h='<thead><tr><th class="lbl">'+cn+' · '+LUNI[Mo-1]+' '+Y+'</th>';
    DAYS.forEach(d=>{const w=new Date(Y,Mo-1,d).getDay();h+='<th class="dz'+(w===0||w===6?' we':'')+(dIso(d)===today()?' tdy':'')+'">'+d+'<small>'+ZS[w]+'</small></th>';});
    t.innerHTML=h+'<th class="dz tt">Total</th></tr></thead><tbody></tbody>';const b=t.tBodies[0];
    const R=(label,o)=>{const tr=document.createElement('tr');if(o.cls)tr.className=o.cls;const l=document.createElement('td');l.className='lbl';l.textContent=label;tr.append(l);
      DAYS.forEach(d=>{const td=document.createElement('td');if(o.inp){const i=document.createElement('input');i.dataset.k=o.key;i.dataset.d=d;i.inputMode='decimal';i.autocomplete='off';show(i,getVal(RC[d],o.key),RC[d].f[o.key]);td.append(i);}
        else paints.push(()=>{const r=o.day(d);td.textContent=r===null||r===undefined||(typeof r==='number'&&!isFinite(r))?'':r;if(o.neg)td.classList.toggle('neg',+r<0);if(o.auto)td.classList.toggle('auto',!!o.auto(d));});tr.append(td);});
      const tt=document.createElement('td');tt.className='tt';paints.push(()=>{const r=o.tot?o.tot():'';tt.textContent=r===null||r===undefined||(typeof r==='number'&&!isFinite(r))?'':r;});tr.append(tt);b.append(tr);return tr;};
    const sum=k=>DAYS.reduce((a,d)=>a+(+RC[d][k]||0),0);
    R('Animale (nr.)',{inp:1,key:'animale',tot:()=>sum('animale')||''});R('Kg intrat',{inp:1,key:'kg',tot:()=>sum('kg')||''});
    R('Preț animal (lei/kg)',{inp:1,key:'pa',tot:()=>T.kg?r2(T.cost/T.kg):''});
    const sec=document.createElement('tr');sec.className='sec';sec.innerHTML='<td class="lbl">Tăieturi — '+({kg:'kg',pct:'% din kg intrat',pret:'lei / kg',val:'valoare lei'}[mode])+'</td><td colspan="'+(n+1)+'"></td>';b.append(sec);
    cs.forEach(c=>{const id=String(c.id);
      if(mode==='kg')R(c.denumire,{inp:1,key:id,tot:()=>r2(T.k[id]||0)||''});
      else if(mode==='pct')R(c.denumire,{day:d=>C[d].kg&&C[d].k[id]?r1(C[d].k[id]/C[d].kg*100):'',tot:()=>T.kg&&T.k[id]?r1(T.k[id]/T.kg*100):''});
      else if(mode==='pret')R(c.denumire,{day:d=>C[d].k[id]&&C[d].pr[id]!=null?r2(C[d].pr[id]):'',auto:d=>C[d].auto[id]&&C[d].k[id],tot:()=>T.k[id]?r2(T.val[id]/T.k[id]):''});
      else R(c.denumire,{day:d=>C[d].val[id]?r2(C[d].val[id]):'',tot:()=>T.val[id]?r2(T.val[id]):''});});
    R('Fire (kg)',{cls:'fire',day:d=>C[d].kg?r2(C[d].fire):'',neg:1,tot:()=>T.kg?r2(T.fire):''});
    R('Fire %',{cls:'calc',day:d=>C[d].kg?r1(C[d].fire/C[d].kg*100):'',tot:()=>T.kg?r1(T.fire/T.kg*100):''});
    R('TOTAL tăiat (kg)',{cls:'fire',day:d=>C[d].oc?r2(C[d].oc):'',tot:()=>T.oc?r2(T.oc):''});
    R('Randament %',{cls:'calc',day:d=>C[d].kg?r1(C[d].oc/C[d].kg*100):'',tot:()=>T.kg?r1(T.oc/T.kg*100):''});
    R('Cost animal (lei)',{cls:'calc',day:d=>C[d].cost?r2(C[d].cost):'',tot:()=>T.cost?r2(T.cost):''});
    R('Valoare tăieturi (lei)',{cls:'calc',day:d=>C[d].tv?r2(C[d].tv):'',tot:()=>T.tv?r2(T.tv):''});
    R('Preț calculat automat (lei/kg)',{cls:'calc',day:d=>C[d].pAuto===null?'':r2(C[d].pAuto),neg:1,tot:()=>T.ak?r2(T.av/T.ak):''});
    paint();}
  // navigare cu Enter în grilă: în jos pe aceeași zi; la capăt, prima celulă a zilei următoare
  $('t').addEventListener('keydown',e=>{const i=e.target;if(e.key!=='Enter'||!i.matches||!i.matches('input[data-k]'))return;e.preventDefault();e.stopPropagation();commit(i);
    const col=[...$('t').querySelectorAll('input[data-d="'+i.dataset.d+'"]')],ix=col.indexOf(i);let nx=e.shiftKey?col[ix-1]:col[ix+1];
    if(!nx&&!e.shiftKey){const nd2=$('t').querySelector('input[data-d="'+(+i.dataset.d+1)+'"]');nx=nd2;}if(nx){nx.focus();nx.select();}});
  $('t').addEventListener('change',e=>{if(e.target.matches&&e.target.matches('input[data-k]'))commit(e.target);});
  $('t').addEventListener('focusin',e=>{const i=e.target;if(i.matches&&i.matches('input[data-k]')){if(i.dataset.f)i.value=i.dataset.f;i.select();}});
  $('t').addEventListener('focusout',e=>{const i=e.target;if(i.matches&&i.matches('input[data-k]')&&i.dataset.f&&i.value===i.dataset.f)i.value=i.dataset.v;});
  function tabs(){const t=$('tabs');t.innerHTML='';cats().forEach(c=>{const b=document.createElement('button');b.className='btn'+(String(c.id)===cat?' on':'');b.textContent=c.denumire;b.onclick=()=>{cat=String(c.id);tabs();draw();if(!$('set').hidden)setari();};t.append(b);});}
  function opts(){$('y').innerHTML=[...new Set([now.getFullYear()-2,now.getFullYear()-1,now.getFullYear(),now.getFullYear()+1,Y])].sort().map(y=>'<option>'+y+'</option>').join('');$('y').value=Y;$('m').innerHTML=LUNI.map((l,i)=>'<option value="'+(i+1)+'">'+l+'</option>').join('');$('m').value=Mo;}
  function nav(d){Mo+=d;if(Mo<1){Mo=12;Y--;}if(Mo>12){Mo=1;Y++;}opts();draw();}
  $('y').onchange=()=>{Y=+$('y').value;draw();};$('m').onchange=()=>{Mo=+$('m').value;draw();};$('pv').onclick=()=>nav(-1);$('nx').onclick=()=>nav(1);$('md').onchange=()=>{mode=$('md').value;draw();};
  $('st').hidden=true;
  $('st').onclick=()=>{$('set').hidden=!$('set').hidden;if(!$('set').hidden){setari();$('set').scrollIntoView({behavior:'smooth',block:'nearest'});}};
  // ===== Setări: categorii, tăieturi, prețuri =====
  function setari(){const s=$('set'),cs=cuts(),cn=(CT.find(c=>String(c.id)===cat)||{}).denumire||'';
    s.innerHTML='<h3 style="margin:0 0 8px">Categorii</h3><div class="bar" id="cl"></div><div class="bar mt"><label class="gr">Categorie nouă<input id="nc"></label><label class="chk"><span>Copiază tăieturile din „'+cn+'”</span><input type="checkbox" id="cp" checked></label><button class="btn p" id="ac">+ Adaugă</button></div><div class="err" id="e1"></div>'+
      '<h3 style="margin:16px 0 8px">Tăieturi — '+cn+'</h3><div class="sc"><table class="tb ed" id="tt"></table></div><div class="bar mt"><label class="gr">Tăietură nouă<input id="nt"></label><button class="btn p" id="at">+ Adaugă</button></div>'+
      '<h3 style="margin:16px 0 8px">Prețuri — '+cn+'</h3><div class="bar"><label>Valabil de la<input type="date" id="dl"></label><span class="mut gr">Preț gol = calculat automat din costul animalului; 0 = fără valoare. Zilele vechi își păstrează prețurile de atunci.</span></div><div class="sc mt"><table class="tb ed" id="tp"></table></div>';
    const q=i=>s.querySelector('#'+i);
    const cl=q('cl');cats().forEach(c=>{const sp=document.createElement('span');sp.className='tag';sp.innerHTML='<span></span> <button class="x" title="Șterge categoria">✕</button>';sp.firstChild.textContent=c.denumire;
      sp.querySelector('button').onclick=async()=>{if(!confirm('Eliminați categoria „'+c.denumire+'”? Datele introduse rămân în foaie, dar nu se mai afișează.'))return;try{await del('TransariCategorii',c.id);CT.splice(CT.indexOf(c),1);if(String(c.id)===cat)cat=CT.length?String(cats()[0].id):null;tabs();draw();setari();}catch(e){q('e1').textContent=e.message;}};cl.append(sp);});
    q('ac').onclick=async()=>{const n=q('nc').value.trim();if(!n){q('e1').textContent='Introduceți numele categoriei.';return;}const id=CT.reduce((a,x)=>Math.max(a,+x.id||0),0)+1,row={id,denumire:n,ordine:CT.reduce((a,x)=>Math.max(a,+x.ordine||0),0)+1};
      try{await save('TransariCategorii',row);CT.push(row);if(q('cp').checked&&cat){let nid=CU.reduce((a,x)=>Math.max(a,+x.id||0),0);const nr=cuts().map(c=>({id:++nid,categorie:id,denumire:c.denumire,ordine:c.ordine}));if(nr.length){await saveMany('TransariTaieturi',nr);CU.push(...nr);}}
        cat=String(id);tabs();draw();setari();}catch(e){q('e1').textContent=e.message;}};
    const tt=q('tt');tt.innerHTML='<thead><tr><th class="n">#</th><th>Denumire</th><th class="n">Ordine</th><th class="n"></th></tr></thead><tbody></tbody>';
    cs.forEach((c,i)=>{const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td><input style="min-width:240px"></td><td class="n" style="white-space:nowrap"><button class="x" title="Mai sus">▲</button><button class="x" title="Mai jos">▼</button></td><td class="n"><button class="x" title="Șterge">✕</button></td>';
      tr.children[0].textContent=i+1;const inp=tr.querySelector('input');inp.value=c.denumire;const[up,dn]=tr.querySelectorAll('td.n button'),rm=tr.children[3].firstChild;
      inp.onchange=async()=>{c.denumire=inp.value.trim()||c.denumire;try{await save('TransariTaieturi',c);draw();}catch(e){q('e1').textContent=e.message;}};
      const sw=async j=>{const o=cs[j];if(!o)return;const a=c.ordine;c.ordine=o.ordine;o.ordine=a;if(+c.ordine===+o.ordine)o.ordine=+c.ordine+(j<i?1:-1);try{await saveMany('TransariTaieturi',[c,o]);draw();setari();}catch(e){q('e1').textContent=e.message;}};
      up.onclick=()=>sw(i-1);dn.onclick=()=>sw(i+1);
      rm.onclick=async()=>{if(!confirm('Ștergeți tăietura „'+c.denumire+'”? Cantitățile introduse rămân în foaie, dar nu se mai afișează.'))return;try{await del('TransariTaieturi',c.id);CU.splice(CU.indexOf(c),1);draw();setari();}catch(e){q('e1').textContent=e.message;}};tt.tBodies[0].append(tr);});
    q('at').onclick=async()=>{const n=q('nt').value.trim();if(!n||!cat)return;const id=CU.reduce((a,x)=>Math.max(a,+x.id||0),0)+1,row={id,categorie:cat,denumire:n,ordine:cs.reduce((a,x)=>Math.max(a,+x.ordine||0),0)+1};
      try{await save('TransariTaieturi',row);CU.push(row);draw();setari();}catch(e){q('e1').textContent=e.message;}};
    const dl=q('dl');dl.value=today();
    const tp=q('tp');const pdraw=()=>{tp.innerHTML='<thead><tr><th class="n">#</th><th>Tăietură</th><th>Preț lei/kg (la data aleasă)</th></tr></thead><tbody></tbody>';
      cs.forEach((c,i)=>{const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td><input type="number" step="any" min="0" placeholder="automat" style="width:130px"></td>';tr.children[0].textContent=i+1;tr.children[1].textContent=c.denumire;
        const inp=tr.querySelector('input'),p=pretEfectiv(PR,cat,c.id,dl.value);inp.value=p===null?'':p;
        inp.onchange=async()=>{const d=dl.value||today(),id=cat+'|'+c.id+'|'+d,row={id,categorie:cat,taietura:c.id,pret:inp.value,de_la:d};try{await save('TransariPreturi',row);const ex=PR.find(x=>String(x.id)===id);if(ex)Object.assign(ex,row);else PR.push(row);paint();}catch(e){q('e1').textContent=e.message;}};tp.tBodies[0].append(tr);});};
    dl.onchange=pdraw;pdraw();}
  opts();tabs();if(cat)draw();else $('t').innerHTML='<tbody><tr><td class="mut">Nicio categorie. Deschideți ⚙ Setări și adăugați una.</td></tr></tbody>';}
