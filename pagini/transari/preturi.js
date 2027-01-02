import{list,save,del}from'../../js/api.js';
import{today,nd}from'../../js/utile.js';
import{pretEfectiv,calcZi,recDin}from'../../js/transari_calc.js';
import{add,luni}from'../../js/saptamani.js';
const r2=v=>+(+v).toFixed(2),pad=n=>String(n).padStart(2,'0');
export async function render(el,u){
  let CT,CU,PR,TR;
  try{[CT,CU,PR,TR]=(await Promise.all(['TransariCategorii','TransariTaieturi','TransariPreturi','Transari'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Prețuri tranșare</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Prețuri tranșare</h2><div class="glass pnl"><div class="seg" id="tabs"></div><div class="bar mt"><label>Valabil de la<input type="date" id="d"></label><span class="mut gr">Preț gol = calculat automat din costul animalului; 0 = fără valoare. Zilele vechi își păstrează prețurile de atunci. Coloanele „Calculat” arată prețul automat pentru ziua, săptămâna (luni–duminică) și luna datei alese.</span><span class="mut" id="stt"></span></div></div><div class="glass pnl mt"><div class="sc"><table class="tb ed" id="t"></table></div></div><div class="glass pnl mt"><b>Istoric prețuri</b><div class="sc mt"><table class="tb" id="h"></table></div></div>';
  {const nota=document.createElement('p');nota.className='mut';nota.textContent='Vizualizare. Prețurile se modifică în Admin › Tranșare (configurare).';el.querySelector('h2').after(nota);
   const blocheaza=()=>{el.querySelectorAll('table input,table select').forEach(i=>{i.readOnly=true;i.disabled=false;i.style.pointerEvents='none';});el.querySelectorAll('table button.x,table button.btn').forEach(b=>b.hidden=true);};
   new MutationObserver(blocheaza).observe(el,{childList:true,subtree:true});setTimeout(blocheaza,0);}
  const $=i=>el.querySelector('#'+i),cats=()=>CT.slice().sort((a,b)=>+a.ordine-+b.ordine||+a.id-+b.id);let cat=CT.length?String(cats()[0].id):null;$('d').value=today();
  const cuts=()=>CU.filter(c=>String(c.categorie)===String(cat)).sort((a,b)=>+a.ordine-+b.ordine||+a.id-+b.id),st=(t,bad)=>{$('stt').textContent=t;$('stt').style.color=bad?'var(--err)':'';};
  const zi=(d,cs)=>calcZi(cs,recDin(TR.find(r=>String(r.id)===cat+'|'+d)),id=>pretEfectiv(PR,cat,id,d));
  const medie=(a,b,cs)=>{let av=0,ak=0;for(let d=a;d<=b;d=add(d,1)){const c=zi(d,cs);av+=c.av;ak+=c.ak;}return ak>0?av/ak:null;};
  function draw(){const D=$('d').value||today(),cs=cuts(),y=+D.slice(0,4),m=+D.slice(5,7),a0=luni(D),m1=y+'-'+pad(m)+'-01',m2=y+'-'+pad(m)+'-'+pad(new Date(y,m,0).getDate());
    const cz=cs.length?zi(D,cs):null,cw=cs.length?medie(a0,add(a0,6),cs):null,cm=cs.length?medie(m1,m2,cs):null;
    const t=$('t');t.innerHTML='<thead><tr><th class="n">#</th><th>Tăietură</th><th>Preț introdus (lei/kg)</th><th class="r">Calculat ziua</th><th class="r">Calculat săptămâna</th><th class="r">Calculat luna</th></tr></thead><tbody></tbody>';
    cs.forEach((c,i)=>{const p=pretEfectiv(PR,cat,c.id,D),tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td><input inputmode="decimal" style="width:110px" placeholder="automat"></td><td class="r"></td><td class="r"></td><td class="r"></td>';const q=tr.children,inp=tr.querySelector('input');
      q[0].textContent=i+1;q[1].textContent=c.denumire;inp.value=p===null?'':p;
      if(p===null){q[3].textContent=cz&&cz.pAuto!==null?r2(cz.pAuto):'';q[4].textContent=cw!==null?r2(cw):'';q[5].textContent=cm!==null?r2(cm):'';}else{q[3].textContent=q[4].textContent=q[5].textContent='—';}
      inp.onchange=async()=>{const v=inp.value.trim().replace(',','.');if(v!==''&&isNaN(+v)){inp.value=p===null?'':p;return;}const d=$('d').value||today(),id=cat+'|'+c.id+'|'+d,row={id,categorie:cat,taietura:c.id,pret:v,de_la:d};
        try{await save('TransariPreturi',row);const ex=PR.find(x=>String(x.id)===id);if(ex)Object.assign(ex,row);else PR.push(row);st('Salvat ✓ (valabil de la '+d+')');draw();hist();}catch(e){st(e.message,1);}};t.tBodies[0].append(tr);});
    if(!cs.length)t.tBodies[0].innerHTML='<tr><td colspan="6" class="mut">Nicio tăietură în această categorie.</td></tr>';hist();}
  function hist(){const h=$('h'),cs=cuts(),nm={};cs.forEach(c=>nm[String(c.id)]=c.denumire);h.innerHTML='<thead><tr><th>Tăietură</th><th class="r">Preț</th><th>Valabil de la</th><th class="n"></th></tr></thead><tbody></tbody>';
    PR.filter(r=>String(r.categorie)===cat&&nm[String(r.taietura)]).sort((a,b)=>nd(b.de_la).localeCompare(nd(a.de_la))||String(nm[a.taietura]).localeCompare(nm[b.taietura])).forEach(r=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td class="r"></td><td></td><td class="n"><button class="x" title="Șterge">✕</button></td>';const q=tr.children;
      q[0].textContent=nm[String(r.taietura)];q[1].textContent=r.pret===''||r.pret==null?'automat':r2(r.pret);q[2].textContent=nd(r.de_la);
      q[3].firstChild.onclick=async()=>{if(!confirm('Ștergeți această modificare de preț?'))return;try{await del('TransariPreturi',r.id);PR.splice(PR.indexOf(r),1);draw();}catch(e){st(e.message,1);}};h.tBodies[0].append(tr);});}
  function tabs(){const t=$('tabs');t.innerHTML='';cats().forEach(c=>{const b=document.createElement('button');b.className='btn'+(String(c.id)===cat?' on':'');b.textContent=c.denumire;b.onclick=()=>{cat=String(c.id);tabs();draw();};t.append(b);});}
  $('d').onchange=draw;tabs();if(cat)draw();}
