import{list,save,saveMany,call}from'../../js/api.js';
import{nrm}from'../../js/cautare.js';
import{nd,today}from'../../js/utile.js';
import{cifN,potrivit}from'../../js/furnizori.js';
const SH=['FacturiIntrate','FacturiLinii','Furnizori','Articole','Depozite','ArticoleFurnizor','Receptii','ReceptiiLinii'];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const zi=d=>{const m=String(d).match(/^(\d{4})-(\d\d)-(\d\d)/);return m?m[3]+'.'+m[2]+'.'+m[1]:String(d||'');};
const KG=/^\s*(kg|kgs|kilo|kilogram)/i,BUC=/^\s*(buc|bucata|bucati|pcs|pc|cut|cutie|cutii|set|pac|pachet)/i;
export async function render(el,u){
  let H,HL,FU,AR,DP,AF,R,RL;
  const load=async()=>{[H,HL,FU,AR,DP,AF,R,RL]=(await Promise.all(SH.map(list))).map(x=>x.rows);};
  try{await load();}catch(e){el.innerHTML='<h2>Recepție marfă</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs și Stoc.gs, rulați migrareArticole(), apoi „New version”.';return;}
  el.innerHTML='<h2>Recepție marfă</h2><div class="glass pnl"><div class="bar"><label>Facturi<select id="s"><option value="n">Nepreluate în stoc</option><option value="p">Preluate</option><option value="">Toate</option></select></label><label class="gr">Căutare<input id="q" placeholder="furnizor, număr factură…"></label><button class="btn" id="r" type="button">↻</button></div><p class="mut">Aici se potrivește fiecare linie de pe factură cu articolul vostru din catalog (ex. „pulpa oi” → „Pulpa oaie”), se alege depozitul și se confirmă recepția: marfa intră în stoc cu lot și dată de expirare. Potrivirea se memorează pentru următoarele facturi ale aceluiași furnizor.</p><div class="sc mt"><table class="tb" id="tb"></table></div></div><div id="ed"></div><datalist id="art"></datalist>';
  const $=i=>el.querySelector('#'+i);
  const act=a=>a.activ!=='Inactiv',eti=a=>a.cod+' · '+a.denumire,dopt=()=>DP.filter(d=>d.activ!=='Inactiv');
  const recDe=h=>R.find(r=>String(r.factura_id)===String(h.id));
  const stare=h=>{const r=recDe(h);return r?(r.stare==='FINAL'?'Preluată':'Mapare salvată'):'Nepreluată';};
  const furn=h=>{const r=recDe(h);if(r)return FU.find(f=>String(f.id)===String(r.furnizor_id));if(h.furnizor_id)return FU.find(f=>String(f.id)===String(h.furnizor_id));return FU.find(f=>cifN(f.cif)&&cifN(f.cif)===cifN(h.cif_furnizor))||FU.find(f=>potrivit(f,h));};
  function draw(){const s=$('s').value,q=nrm($('q').value),t=$('tb');
    const rows=H.filter(h=>{const st=stare(h);return(!s||(s==='n'?st!=='Preluată':st==='Preluată'))&&(!q||nrm([h.furnizor,h.nr_factura,h.cif_furnizor].join(' ')).includes(q));}).sort((a,b)=>String(nd(b.data_factura)).localeCompare(String(nd(a.data_factura))));
    t.innerHTML='<thead><tr><th>Data</th><th>Nr. factură</th><th>Furnizor (pe factură)</th><th class="r">Total</th><th class="r">Linii</th><th>Stare</th><th class="n"></th></tr></thead><tbody></tbody>';
    rows.forEach(h=>{const tr=document.createElement('tr'),st=stare(h);tr.innerHTML='<td></td><td></td><td></td><td class="r"></td><td class="r"></td><td></td><td class="n"><button class="btn s" type="button">Deschide</button></td>';const c=tr.children;
      c[0].textContent=zi(nd(h.data_factura));c[1].textContent=h.nr_factura||'';c[2].textContent=h.furnizor||'';c[3].textContent=h.total_factura||'';c[4].textContent=HL.filter(l=>String(l.factura)===String(h.id)).length;c[5].innerHTML='<span class="tag'+(st==='Preluată'?' ok':'')+'"></span>';c[5].firstChild.textContent=st;
      c[6].firstChild.onclick=()=>edit(h);t.tBodies[0].append(tr);});
    if(!rows.length)t.tBodies[0].innerHTML='<tr><td colspan="7" class="mut">Nicio factură pentru filtrul ales. Scanați facturile în „Scanare factură”.</td></tr>';}
  function edit(h){const box=$('ed');box.innerHTML='';const rec=recDe(h),fin=!!rec&&rec.stare==='FINAL';
    const lines=HL.filter(l=>String(l.factura)===String(h.id)).sort((a,b)=>(+a.nr_crt||0)-(+b.nr_crt||0));
    let F=furn(h);const savedL={};if(rec)RL.filter(x=>String(x.receptie_id)===String(rec.id)).forEach(x=>savedL[String(x.factura_linie_id)]=x);
    const dflt=(dopt().find(d=>d.tip_depozit==='MATERII_PRIME')||dopt()[0]||{}).id||'';
    const p=document.createElement('div');p.className='glass pnl mt';
    p.innerHTML='<div class="hd"><b></b><span class="tag"></span></div><div class="bar"><label class="gr">Furnizor<select class="fu"></select></label><button class="btn s" type="button" data-a="nf">+ Furnizor nou din factură</button><label>Data recepției<input type="date" class="dr"></label><label>Depozit implicit<select class="dd"></select></label></div><div class="err er"></div><div class="sc mt"><table class="tb ed"></table></div><div class="bar mt"><button class="btn" data-a="sv" type="button">💾 Salvează maparea</button><button class="btn p" data-a="ok" type="button">✔ Confirmă recepția (intră în stoc)</button><button class="btn d" data-a="re" type="button">Redeschide</button><button class="btn" data-a="cl" type="button">Închide</button></div>';
    box.append(p);const $p=s=>p.querySelector(s),er=$p('.er');
    $p('b').textContent='Factura '+(h.nr_factura||'')+' · '+(h.furnizor||'')+' · '+zi(nd(h.data_factura));const tg=$p('.tag');tg.textContent=fin?'Preluată în stoc':rec?'Mapare salvată':'Nepreluată';tg.className='tag'+(fin?' ok':'');
    $p('.fu').innerHTML='<option value=""></option>'+FU.filter(f=>f.activ!=='Inactiv').map(f=>'<option value="'+f.id+'">'+esc(f.nume)+(f.cif?' · '+esc(f.cif):'')+'</option>').join('');$p('.fu').value=F?F.id:'';
    $p('.dr').value=rec?nd(rec.data_receptie):(nd(h.data_factura)||today());$p('.dd').innerHTML='<option value=""></option>'+dopt().map(d=>'<option value="'+d.id+'">'+esc(d.denumire)+'</option>').join('');$p('.dd').value=rec&&rec.depozit_id?rec.depozit_id:dflt;
    $('art').innerHTML=AR.filter(act).sort((a,b)=>String(a.denumire).localeCompare(String(b.denumire))).map(a=>'<option value="'+esc(eti(a))+'">').join('');
    const afOf=l=>F?AF.find(x=>String(x.furnizor_id)===String(F.id)&&nrm(x.denumire_furnizor)===nrm(l.produs)):null;
    const S={};   // starea fiecărei linii
    const qty=(l,ar,af)=>{const cant=+l.cant||0,kgL=KG.test(l.um||''),bucL=BUC.test(l.um||'');let kg='',buc='';
      if(af&&+af.factor_kg>0){kg=+(cant*+af.factor_kg).toFixed(3);buc=bucL?cant:'';}else if(kgL){kg=cant;}else if(bucL){buc=cant;if(ar&&+ar.kg_per_buc>0)kg=+(cant*+ar.kg_per_buc).toFixed(3);}return{kg,buc};};
    lines.forEach(l=>{const sv=savedL[String(l.id)];
      if(sv)S[l.id]={articol_id:sv.articol_id,depozit_id:sv.depozit_id,kg:sv.cantitate_kg,buc:sv.cantitate_buc,lf:sv.lot_furnizor,pr:nd(sv.data_productie),ex:nd(sv.data_expirare),ign:sv.ignorat==='DA',lot_id:sv.lot_id,rid:sv.id,sug:false};
      else{const af=afOf(l),ar=af?AR.find(a=>String(a.id)===String(af.articol_id)):AR.find(a=>act(a)&&nrm(a.denumire)===nrm(l.produs)),q=qty(l,ar,af);
        S[l.id]={articol_id:ar?ar.id:'',depozit_id:ar?((af&&af.depozit_id)||ar.depozit_implicit_id||$p('.dd').value):'',kg:q.kg,buc:q.buc,lf:l.lot||'',pr:nd(l.prod),ex:nd(l.exp),ign:false,lot_id:'',rid:'',sug:!!ar&&!af};}});
    const t=$p('table');t.innerHTML='<thead><tr><th class="n">#</th><th>Produs pe factură</th><th>UM</th><th class="r">Cant.</th><th>Articol propriu</th><th>Depozit</th><th class="r">Kg</th><th class="r">Buc</th><th>Lot furnizor</th><th>Producție</th><th>Expirare</th><th>Ignoră</th></tr></thead><tbody></tbody>';
    lines.forEach((l,i)=>{const s=S[l.id],tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td></td><td class="r"></td><td><input list="art" style="min-width:210px" placeholder="alegeți articolul…"></td><td><select style="max-width:150px"></select></td><td class="r"><input inputmode="decimal" style="width:78px;text-align:right"></td><td class="r"><input inputmode="decimal" style="width:64px;text-align:right"></td><td><input style="width:100px"></td><td><input type="date"></td><td><input type="date"></td><td><input type="checkbox"></td>';const c=tr.children;
      c[0].textContent=l.nr_crt||i+1;c[1].textContent=l.produs||'';c[2].textContent=l.um||'';c[3].textContent=l.cant||'';
      const ia=c[4].firstChild,ds=c[5].firstChild,kg=c[6].firstChild,bc=c[7].firstChild,lf=c[8].firstChild,pr=c[9].firstChild,ex=c[10].firstChild,ig=c[11].firstChild;
      ds.innerHTML='<option value=""></option>'+dopt().map(d=>'<option value="'+d.id+'">'+esc(d.denumire)+'</option>').join('');
      const ar0=AR.find(a=>String(a.id)===String(s.articol_id));ia.value=ar0?eti(ar0):'';ds.value=s.depozit_id||'';kg.value=s.kg??'';bc.value=s.buc??'';lf.value=s.lf||'';pr.value=s.pr||'';ex.value=s.ex||'';ig.checked=s.ign;
      if(s.sug)ia.style.outline='2px solid #d98200';
      const dis=()=>{[ia,ds,kg,bc,lf,pr,ex].forEach(x=>x.disabled=s.ign||fin);ig.disabled=fin;tr.style.opacity=s.ign?.5:1;};dis();
      ia.onchange=()=>{const a=AR.find(x=>act(x)&&eti(x)===ia.value.trim())||AR.find(x=>act(x)&&String(x.denumire)===ia.value.trim());
        if(!a){ia.value='';s.articol_id='';alert('Articolul nu există în catalog. Adăugați-l în Admin › Articole.');return;}
        s.articol_id=a.id;ia.value=eti(a);ia.style.outline='';const af=afOf(l);if(!s.depozit_id){s.depozit_id=(af&&af.depozit_id)||a.depozit_implicit_id||$p('.dd').value;ds.value=s.depozit_id||'';}
        const q=qty(l,a,af);if(q.kg!==''&&(kg.value===''||s.sug)){s.kg=q.kg;kg.value=q.kg;}if(q.buc!==''&&bc.value===''){s.buc=q.buc;bc.value=q.buc;}s.sug=false;};
      ds.onchange=()=>{s.depozit_id=ds.value;};kg.onchange=()=>{s.kg=kg.value.replace(',','.');};bc.onchange=()=>{s.buc=bc.value.replace(',','.');};lf.onchange=()=>{s.lf=lf.value.trim();};pr.onchange=()=>{s.pr=pr.value;};ex.onchange=()=>{s.ex=ex.value;};ig.onchange=()=>{s.ign=ig.checked;dis();};
      t.tBodies[0].append(tr);});
    if(!lines.length)t.tBodies[0].innerHTML='<tr><td colspan="12" class="mut">Factura nu are linii.</td></tr>';
    [$p('.fu'),$p('.dr'),$p('.dd')].forEach(x=>x.disabled=fin);$p('[data-a=sv]').disabled=$p('[data-a=ok]').disabled=fin;$p('[data-a=nf]').disabled=fin;$p('[data-a=re]').hidden=!fin;
    $p('.fu').onchange=()=>{F=FU.find(f=>String(f.id)===$p('.fu').value)||null;};
    $p('[data-a=nf]').onclick=async()=>{if(!h.furnizor){er.textContent='Factura nu are nume de furnizor.';return;}if(!confirm('Creați furnizorul „'+h.furnizor+'” (CIF '+(h.cif_furnizor||'—')+')?'))return;try{const r={nume:h.furnizor,cif:h.cif_furnizor||'',alias:'',carcas:'',activ:'Activ'},rs=await save('Furnizori',r);r.id=rs.id;FU.push(r);F=r;$p('.fu').innerHTML+='<option value="'+r.id+'">'+esc(r.nume)+'</option>';$p('.fu').value=r.id;}catch(e){er.textContent=e.message;}};
    async function salveaza(){er.textContent='';if(!F){throw new Error('Alegeți furnizorul.');}
      const row={id:rec?rec.id:'',data_receptie:$p('.dr').value||today(),furnizor_id:F.id,tip_receptie:'MATERII',factura_id:h.id,nr_factura_ref:h.nr_factura||'',depozit_id:$p('.dd').value,stare:'PROVIZORIU',observatii:'',utilizator:u.utilizator,creat:rec?rec.creat:new Date().toISOString().slice(0,19).replace('T',' '),finalizat:''};
      const r1=await save('Receptii',row),rid=r1.id;
      const rows=lines.map((l,i)=>{const s=S[l.id];return{id:s.rid||'',receptie_id:rid,nr_crt:l.nr_crt||i+1,articol_id:s.articol_id||'',depozit_id:s.depozit_id||'',lot_id:s.lot_id||'',cantitate_buc:s.buc===''?'':s.buc,cantitate_kg:s.kg===''?'':s.kg,den_furnizor:l.produs||'',um_factura:l.um||'',cant_factura:l.cant||'',lot_furnizor:s.lf||'',data_productie:s.pr||'',data_expirare:s.ex||'',factura_linie_id:l.id,ignorat:s.ign?'DA':'NU',observatii:''};});
      if(rows.length)await saveMany('ReceptiiLinii',rows);await load();return rid;}
    $p('[data-a=sv]').onclick=async()=>{try{await salveaza();tg.textContent='Mapare salvată';er.style.color='';er.textContent='';draw();}catch(e){er.textContent=e.message;}};
    $p('[data-a=ok]').onclick=async()=>{try{const rid=await salveaza();await call('recepPosteaza',{receptie_id:rid});
        for(const l of lines){const s=S[l.id];if(s.ign||!s.articol_id)continue;const cant=+l.cant||0,kgv=+s.kg||0,ex=AF.find(x=>String(x.furnizor_id)===String(F.id)&&nrm(x.denumire_furnizor)===nrm(l.produs));
          const fac=!KG.test(l.um||'')&&cant>0&&kgv>0?+(kgv/cant).toFixed(4):'';
          try{await save('ArticoleFurnizor',{id:ex?ex.id:'',furnizor_id:F.id,denumire_furnizor:l.produs,articol_id:s.articol_id,um_furnizor:l.um||'',factor_kg:fac,depozit_id:s.depozit_id||'',activ:'Activ'});}catch(e){}}
        await load();box.innerHTML='';draw();}catch(e){er.textContent=e.message;}};
    $p('[data-a=re]').onclick=async()=>{try{await call('recepStorneaza',{receptie_id:rec.id});await load();edit(H.find(x=>String(x.id)===String(h.id)));draw();}catch(e){er.textContent=e.message;}};
    $p('[data-a=cl]').onclick=()=>{box.innerHTML='';};p.scrollIntoView({behavior:'smooth',block:'start'});}
  ['s'].forEach(i=>$(i).onchange=draw);$('q').oninput=draw;$('r').onclick=async()=>{try{await load();draw();}catch(e){alert(e.message);}};draw();}
