import{call,save}from'../../js/api.js';
import{nrm}from'../../js/cautare.js';
const f3=v=>+(+v).toFixed(3),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TIP={RECEPTIE:'Recepție',PRODUCTIE_INTRARE:'Intrare producție',CONSUM_PRODUCTIE:'Consum producție',TRANSARE_INTRARE:'Tranșare (intrare)',TRANSARE_IESIRE:'Tranșare (ieșire)',VANZARE_IESIRE:'Ieșire vânzare',TRANSFER:'Transfer',AJUSTARE:'Ajustare',INTRARE_MANUALA:'Intrare manuală',IESIRE_MANUALA:'Ieșire manuală'};
const loc=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());};
export async function render(el,u){
  let S;try{S=await call('stocSumar');}catch(e){el.innerHTML='<h2>Loturi</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs și Stoc.gs, rulați setup() și migrareArticole(), apoi „New version”.';return;}
  el.innerHTML='<h2>Loturi</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="q" placeholder="cod lot, articol, cod…"></label><label>Stare<select id="s"><option value="">Toate</option><option value="stoc">Cu stoc</option><option value="epuizat">Epuizate</option><option value="expirat">Expirate cu stoc</option></select></label><button class="btn" id="r" type="button">↻</button></div><p class="mut" id="n"></p><div class="sc mt"><table class="tb" id="tb"></table></div></div><div class="glass pnl mt" id="tr" hidden></div>';
  const $=i=>el.querySelector('#'+i),azi=loc();let A={},D={},sel=null;
  const idx=()=>{A={};D={};S.articole.forEach(a=>A[a.id]=a);S.depozite.forEach(d=>D[d.id]=d);};idx();
  function draw(){const q=$('q').value,st=$('s').value,t=$('tb');
    const rem={};S.rows.forEach(r=>{if(r.lot_id==='')return;const o=rem[r.lot_id]||(rem[r.lot_id]={kg:0,buc:0,d:[]});o.kg+=r.kg;o.buc+=r.buc;if(r.kg>0.0005||r.buc>0.0005)o.d.push((D[r.depozit_id]||{}).denumire||'?');});
    const rows=S.loturi.filter(l=>{const a=A[l.articol_id]||{},r=rem[l.id]||{kg:0};if(q&&!nrm([l.cod_lot,a.cod,a.denumire,l.lot_furnizor].join(' ')).includes(q&&nrm(q)))return false;
      if(st==='stoc')return r.kg>0.0005;if(st==='epuizat')return r.kg<=0.0005;if(st==='expirat')return r.kg>0.0005&&l.data_expirare&&l.data_expirare<azi;return true;}).sort((x,y)=>y.id-x.id);
    $('n').textContent=rows.length+' loturi';
    t.innerHTML='<thead><tr><th>Lot</th><th>Cod</th><th>Articol</th><th>Creat</th><th>Producție</th><th>Expirare</th><th>Sursă</th><th class="r" data-s>Rămas kg</th><th>Unde se află</th><th>Stare</th></tr></thead><tbody></tbody>';
    rows.forEach(l=>{const a=A[l.articol_id]||{},r=rem[l.id]||{kg:0,d:[]},tr=document.createElement('tr');tr.style.cursor='pointer';tr.innerHTML='<td></td><td></td><td></td><td></td><td></td><td></td><td></td><td class="r"></td><td></td><td></td>';const c=tr.children;
      c[0].innerHTML='<b></b>';c[0].firstChild.textContent=l.cod_lot;c[1].textContent=a.cod||'';c[2].textContent=a.denumire||'';c[3].textContent=l.data_creare;c[4].textContent=l.data_productie;c[5].textContent=l.data_expirare;c[6].textContent=l.sursa_tip;c[7].textContent=f3(r.kg);c[8].textContent=[...new Set(r.d)].join(', ');
      const ex=l.data_expirare&&l.data_expirare<azi&&r.kg>0.0005;c[9].innerHTML='<span class="tag'+(r.kg>0.0005&&!ex?' ok':'')+'"></span>';c[9].firstChild.textContent=r.kg<=0.0005?'Epuizat':ex?'Expirat':'În stoc';if(ex)c[5].style.color='#d33';
      tr.onclick=()=>open(l);t.tBodies[0].append(tr);});
    if(!rows.length)t.tBodies[0].innerHTML='<tr><td colspan="10" class="mut">Niciun lot. Loturile se creează automat la fiecare intrare de marfă.</td></tr>';}
  async function open(l){sel=l;const b=$('tr');b.hidden=false;b.innerHTML='<div class="hd"><b></b></div><div class="bar mt"><label>Expirare<input type="date" id="ex"></label><label>Lot furnizor<input id="lf" style="width:140px"></label><button class="btn s" id="sv" type="button">Salvează</button></div><p class="mut" id="sm"></p><div class="sc"><table class="tb" id="tt"></table></div>';
    const a=A[l.articol_id]||{};b.querySelector('b').textContent='Lot '+l.cod_lot+' — '+(a.cod||'')+' · '+(a.denumire||'')+' — de la intrare până la ultima mișcare';b.querySelector('#ex').value=l.data_expirare||'';b.querySelector('#lf').value=l.lot_furnizor||'';
    b.querySelector('#sv').onclick=async()=>{try{await save('Loturi',Object.assign({},l,{data_expirare:b.querySelector('#ex').value,lot_furnizor:b.querySelector('#lf').value.trim()}));l.data_expirare=b.querySelector('#ex').value;l.lot_furnizor=b.querySelector('#lf').value.trim();b.querySelector('#sm').textContent='Salvat.';draw();}catch(e){alert(e.message);}};
    try{const r=await call('lotTrace',{lot_id:l.id});let sold=0,intr=0,iesit=0;const t=b.querySelector('#tt');
      t.innerHTML='<thead><tr><th>Data / ora</th><th>Mișcare</th><th>Depozit</th><th class="r">Kg</th><th class="r">Buc</th><th class="r">Sold lot (kg)</th><th>Sursă</th><th>Utilizator</th><th>Observații</th></tr></thead><tbody></tbody>';
      r.rows.forEach(m=>{const k=+m.cantitate_kg||0,tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td></td><td class="r"></td><td class="r"></td><td class="r"></td><td></td><td></td><td></td>';const c=tr.children;
        if(m.tip_miscare!=='TRANSFER'){sold+=k;if(k>0)intr+=k;else iesit-=k;}
        c[0].textContent=String(m.data_ora).slice(0,16);c[1].textContent=TIP[m.tip_miscare]||m.tip_miscare;c[2].textContent=(D[m.depozit_id]||{}).denumire||'';c[3].textContent=f3(k);c[3].style.color=k<0?'#d33':'#188a4a';c[4].textContent=f3(m.cantitate_buc);c[5].textContent=f3(sold);c[6].textContent=m.sursa_tip?m.sursa_tip+(m.sursa_id!==''&&m.sursa_id!==0?' #'+m.sursa_id:''):'';c[7].textContent=m.utilizator||'';c[8].textContent=m.observatii||'';
        if(String(m.observatii).indexOf('STORNARE')===0||m.stornat_de)tr.style.opacity='.6';t.tBodies[0].append(tr);});
      b.querySelector('#sm').textContent='Intrat '+f3(intr)+' kg · Ieșit '+f3(iesit)+' kg · Rămas '+f3(sold)+' kg (transferurile între depozite nu schimbă totalul lotului).';
    }catch(e){b.querySelector('#sm').textContent=e.message;}b.scrollIntoView({behavior:'smooth',block:'nearest'});}
  $('q').oninput=draw;$('s').onchange=draw;$('r').onclick=async()=>{try{S=await call('stocSumar');idx();draw();}catch(e){alert(e.message);}};draw();}
