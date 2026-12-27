import{call}from'../../js/api.js';
import{nrm}from'../../js/cautare.js';
const f3=v=>+(+v).toFixed(3),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ORD=['PRODUS_FINIT','SEMIPRODUS','MATERIE_PRIMA','TAIETURA','ANIMAL','AMBALAJ'],TN={PRODUS_FINIT:'Produse finite',SEMIPRODUS:'Semiprocesate',MATERIE_PRIMA:'Materii prime',TAIETURA:'Tăieturi',ANIMAL:'Animale',AMBALAJ:'Ambalaje'};
const loc=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());};
export async function render(el,u){
  let S;try{S=await call('stocSumar');}catch(e){el.innerHTML='<h2>Stoc pe depozit</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs și Stoc.gs, rulați setup() și migrareArticole(), apoi „New version”.';return;}
  el.innerHTML='<h2>Stoc pe depozit</h2><div class="glass pnl"><div class="bar"><label>Depozit<select id="d"></select></label><label>Tip<select id="t"></select></label><label class="gr">Căutare<input id="q" placeholder="cod, denumire sau lot…"></label><label class="chk"><span>Pe loturi</span><input type="checkbox" id="l"></label><button class="btn" id="r" type="button">↻</button></div><p class="mut" id="i"></p><div class="sc mt"><table class="tb" id="tb"></table></div></div>';
  const $=i=>el.querySelector('#'+i),azi=loc();let A={},D={},L={};
  const idx=()=>{A={};D={};L={};S.articole.forEach(a=>A[a.id]=a);S.depozite.forEach(d=>D[d.id]=d);S.loturi.forEach(l=>L[l.id]=l);};idx();
  $('d').innerHTML='<option value="">Toate depozitele</option>'+S.depozite.filter(d=>d.activ!=='Inactiv').map(d=>'<option value="'+d.id+'">'+esc(d.denumire)+'</option>').join('')+'<option value="-">(fără depozit)</option>';
  $('t').innerHTML='<option value="">Toate tipurile</option>'+ORD.map(t=>'<option value="'+t+'">'+TN[t]+'</option>').join('');
  const ao=a=>ORD.indexOf(a.tip_articol)*1e6+(+a.ordine_afisare||0)*1e3;
  function draw(){const dep=$('d').value,tip=$('t').value,q=$('q').value,lot=$('l').checked,t=$('tb');
    const rows=S.rows.filter(r=>(!dep||(dep==='-'?r.depozit_id==='':String(r.depozit_id)===dep))&&(!tip||(A[r.articol_id]||{}).tip_articol===tip)).filter(r=>{const a=A[r.articol_id]||{},l=L[r.lot_id]||{};return!q||nrm([a.cod,a.denumire,l.cod_lot].join(' ')).includes(nrm(q));});
    const neg=rows.filter(r=>r.kg<-0.0005).length;$('i').textContent=rows.length+' rânduri de stoc'+(neg?' · '+neg+' cu stoc NEGATIV (ieșiri fără intrare — verificați)':'');$('i').style.color=neg?'#d33':'';
    if(lot){t.innerHTML='<thead><tr><th>Cod</th><th>Articol</th><th>Lot</th><th>Producție</th><th>Expirare</th><th>Depozit</th><th class="r" data-s>Kg</th><th class="r" data-s>Buc</th></tr></thead><tbody></tbody>';
      rows.sort((x,y)=>ao(A[x.articol_id]||{})-ao(A[y.articol_id]||{})||String((A[x.articol_id]||{}).denumire).localeCompare(String((A[y.articol_id]||{}).denumire))||String((L[x.lot_id]||{}).data_expirare||'9').localeCompare(String((L[y.lot_id]||{}).data_expirare||'9'))).forEach(r=>{
        const a=A[r.articol_id]||{},l=L[r.lot_id]||{},tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td></td><td></td><td></td><td></td><td class="r"></td><td class="r"></td>';const c=tr.children;
        c[0].textContent=a.cod||'';c[1].textContent=a.denumire||'';c[2].textContent=l.cod_lot||(r.lot_id===''?'— fără lot —':'');c[3].textContent=l.data_productie||'';c[4].textContent=l.data_expirare||'';c[5].textContent=(D[r.depozit_id]||{}).denumire||'—';c[6].textContent=f3(r.kg);c[7].textContent=f3(r.buc);
        if(l.data_expirare&&l.data_expirare<azi){c[4].style.color='#d33';c[4].textContent+=' (expirat)';}else if(l.data_expirare&&l.data_expirare<=new Date(Date.now()+7*864e5).toISOString().slice(0,10)){c[4].style.color='#d98200';}
        if(r.kg<-0.0005)c[6].style.color='#d33';t.tBodies[0].append(tr);});}
    else{const dids=[...new Set(rows.map(r=>r.depozit_id))].sort((a,b)=>(a===''?1:0)-(b===''?1:0)||a-b);
      t.innerHTML='<thead><tr><th>Cod</th><th>Articol</th><th>Tip</th>'+dids.map(d=>'<th class="r" data-s>'+esc((D[d]||{}).denumire||'(fără depozit)')+' kg</th>').join('')+'<th class="r" data-s>Total kg</th><th class="r" data-s>Total buc</th></tr></thead><tbody></tbody>';
      const by={};rows.forEach(r=>{(by[r.articol_id]=by[r.articol_id]||[]).push(r);});
      Object.keys(by).map(Number).sort((x,y)=>ao(A[x]||{})-ao(A[y]||{})||String((A[x]||{}).denumire).localeCompare(String((A[y]||{}).denumire))).forEach(id=>{
        const a=A[id]||{},tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td></td>'+dids.map(()=>'<td class="r"></td>').join('')+'<td class="r"></td><td class="r"></td>';const c=tr.children;
        c[0].textContent=a.cod||'';c[1].textContent=a.denumire||'';c[2].textContent=TN[a.tip_articol]||'';let tk=0,tb=0;
        dids.forEach((d,j)=>{const m=by[id].filter(r=>r.depozit_id===d),k=m.reduce((s,r)=>s+r.kg,0);tk+=k;tb+=m.reduce((s,r)=>s+r.buc,0);c[3+j].textContent=m.length?f3(k):'';if(k<-0.0005)c[3+j].style.color='#d33';});
        c[3+dids.length].textContent=f3(tk);c[4+dids.length].textContent=f3(tb);if(tk<-0.0005)c[3+dids.length].style.color='#d33';t.tBodies[0].append(tr);});}
    if(!t.tBodies[0].rows.length)t.tBodies[0].innerHTML='<tr><td colspan="9" class="mut">Nu există stoc pentru filtrul ales. Stocul apare după intrările din producție (Intrare), recepții sau operații manuale (Depozit › Mișcări).</td></tr>';}
  const reload=async()=>{try{S=await call('stocSumar');idx();draw();}catch(e){alert(e.message);}};
  ['d','t','l'].forEach(i=>$(i).onchange=draw);$('q').oninput=draw;$('r').onclick=reload;draw();}
