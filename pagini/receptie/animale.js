import{list,save,del,call}from'../../js/api.js';
import{today,nd,uid}from'../../js/utile.js';
import{expr}from'../../js/transari_calc.js';
import{combo}from'../../js/cautare.js';
import{esteCarcas,eAnimal,litera,indLitera,PARTI,nrParti,kgAnimal,nrAnimale}from'../../js/furnizori.js';
const r2=v=>+(+v).toFixed(2);
export async function render(el,u){
  let IA,IL,FU,AR,DP,LT;
  const load=async()=>{[IA,IL,FU,AR,DP,LT]=(await Promise.all(['IntrariAnimale','IntrariAnimaleLinii','Furnizori','Articole','Depozite','Loturi'].map(list))).map(x=>x.rows);};
  try{await load();}catch(e){el.innerHTML='<h2>Intrare animale</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs și Stoc.gs, rulați migrareArticole(), apoi „New version”.';return;}
  el.innerHTML='<h2>Intrare animale</h2><div class="glass pnl"><div class="bar"><label>Data<input type="date" id="d"></label><label class="gr">Furnizor (carcas)<div id="cf"></div></label><button class="btn p" id="nou" type="button">+ Intrare nouă</button></div><p class="mut">Fiecare intrare este separată (un furnizor poate veni de mai multe ori pe zi). Introduceți greutățile, verificați, apoi „Înregistrează final”: animalele intră în depozitul ales, cu lot. 4 bucăți = 1 animal; 2 = 0,5; 1 = 0,25. Codul animalului (A, B, C…) continuă pe tot parcursul zilei, separat pentru fiecare tip. Tipurile de animale sunt articolele cu „mod_receptie” ANIMAL_4_PARTI / ANIMAL_BUCATI din Admin › Articole.</p></div><div id="lst"></div><datalist id="pcl"></datalist>';
  const $=i=>el.querySelector('#'+i),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let date=today(),cur=null;const open=new Set(),tm={};$('d').value=date;
  const act=a=>a.activ!=='Inactiv',eti=a=>a.cod+' · '+a.denumire,sup=()=>FU.filter(f=>esteCarcas(f.carcas)&&f.activ!=='Inactiv'),tipuri=()=>AR.filter(a=>eAnimal(a)&&act(a)).sort((a,b)=>(+a.ordine_afisare||99)-(+b.ordine_afisare||99)||String(a.denumire).localeCompare(String(b.denumire)));
  const prod=()=>AR.filter(a=>!eAnimal(a)&&act(a)).sort((a,b)=>String(a.denumire).localeCompare(String(b.denumire)));
  const dopt=()=>DP.filter(d=>d.activ!=='Inactiv'),dImpl=()=>{const d=dopt().find(x=>x.tip_depozit==='CARCASE')||dopt()[0];return d?d.id:'';};
  $('pcl').innerHTML=prod().map(a=>'<option value="'+esc(eti(a))+'">').join('');
  const cf=combo($('cf'),{items:sup(),text:x=>x.nume,placeholder:sup().length?'Alegeți furnizorul…':'Niciun furnizor cu „carcas” (Comenzi materii prime › Furnizor nou, sau Admin › Furnizori)',onPick:x=>cur=x});
  const ln=h=>IL.filter(l=>String(l.intrare)===String(h.id));
  const saveL=l=>{clearTimeout(tm[l.id]);tm[l.id]=setTimeout(async()=>{try{await save('IntrariAnimaleLinii',l);}catch(e){alert(e.message);}},350);};
  const nume=id=>(AR.find(a=>String(a.id)===String(id))||{}).denumire||'?';
  const urm=t=>{const ids=new Set(IA.filter(h=>nd(h.data)===date).map(h=>String(h.id)));let mx=-1;IL.forEach(l=>{if(l.tip==='animal'&&ids.has(String(l.intrare))&&String(l.articol_id)===String(t.id))mx=Math.max(mx,indLitera(l.cod));});return litera(mx+1);};
  const sumar=h=>{const L=ln(h),p=[];tipuri().forEach(t=>{const m=L.filter(l=>(l.tip==='animal'||l.tip==='bucati')&&String(l.articol_id)===String(t.id));if(!m.length)return;const n=m.reduce((s,l)=>s+nrAnimale(l),0),kg=m.reduce((s,l)=>s+(l.tip==='animal'?kgAnimal(l):(+l.kg||0)),0);p.push(t.denumire+' '+r2(n)+' '+(t.mod_receptie==='ANIMAL_4_PARTI'?'animale':'buc')+' · '+r2(kg)+' kg');});
    const pk=L.filter(l=>l.tip==='produs').reduce((s,l)=>s+(+l.kg||0),0);if(pk)p.push('Produse prelucrate '+r2(pk)+' kg');return p.join('  |  ')||'Nicio linie încă';};
  function draw(){const lst=$('lst');lst.innerHTML='';date=$('d').value||today();const D=IA.filter(h=>nd(h.data)===date).sort((a,b)=>String(a.creat).localeCompare(String(b.creat)));
    if(!D.length)lst.innerHTML='<div class="glass pnl mt"><span class="mut">Nicio intrare la data aleasă. Alegeți furnizorul și apăsați „+ Intrare nouă”.</span></div>';
    D.forEach(h=>lst.append(card(h,D)));}
  function card(h,D){const c=document.createElement('div');c.className='glass pnl mt';c.dataset.mid='i:'+h.id;const k=D.filter(x=>String(x.furnizor_id)===String(h.furnizor_id)).indexOf(h)+1,fin=()=>String(h.stare)==='final';
    c.innerHTML='<div class="hd"><b></b><span class="tag"></span></div><p class="mut sm"></p><div class="bar"><label>Depozit<select class="dp"></select></label><label>Nr. factură<input class="nf" style="width:130px"></label><label title="Lotul de la furnizor / abator">Lot furnizor<input class="lf" style="width:120px"></label><label>Data producției<input type="date" class="pr"></label><label>Data expirării<input type="date" class="ex"></label><label class="gr">Observații<input class="ob"></label><button class="btn" data-a="op" type="button"></button><button class="btn p" data-a="fin" type="button"></button><button class="btn d" data-a="del" type="button">Șterge</button></div><div class="err er"></div><div class="cor mt" hidden></div>';
    const $c=s=>c.querySelector(s),box=$c('.cor');$c('b').textContent=((FU.find(f=>String(f.id)===String(h.furnizor_id))||{}).nume||h.furnizor||'?')+' · intrarea '+k;
    $c('.dp').innerHTML='<option value=""></option>'+dopt().map(d=>'<option value="'+d.id+'">'+esc(d.denumire)+'</option>').join('');$c('.dp').value=h.depozit_id||'';
    const lots=()=>{const s=new Set(ln(h).map(l=>l.lot_id).filter(Boolean));return[...s].map(i=>(LT.find(x=>String(x.id)===String(i))||{}).cod_lot).filter(Boolean);};
    const eti2=()=>{const f=fin();const t=$c('.tag');t.textContent=f?'Final · în stoc':'Provizoriu';t.className='tag'+(f?' ok':'');$c('[data-a=fin]').textContent=f?'Redeschide':'Înregistrează final';$c('[data-a=op]').textContent=open.has(h.id)?'Ascunde':'Deschide';$c('.sm').textContent=sumar(h)+(f&&lots().length?'   ·   Loturi: '+lots().join(', '):'');
      $c('.dp').disabled=$c('.nf').disabled=$c('.ob').disabled=$c('.lf').disabled=$c('.pr').disabled=$c('.ex').disabled=f;};
    const gI=()=>{try{return JSON.parse(h.loturi_info||'{}');}catch(e){return{};}},sI=o=>{h.loturi_info=JSON.stringify(o);};const i0=gI()._||{};$c('.lf').value=i0.lf||'';$c('.pr').value=i0.pr||'';$c('.ex').value=i0.ex||'';
    $c('.nf').value=h.nr_factura||'';$c('.ob').value=h.observatii||'';
    const sh=async()=>{try{await save('IntrariAnimale',h);}catch(e){$c('.er').textContent=e.message;}};
    [['.lf','lf'],['.pr','pr'],['.ex','ex']].forEach(([q,k])=>{$c(q).onchange=()=>{const o=gI();o._=Object.assign({},o._||{},{[k]:$c(q).value.trim()});sI(o);sh();};});
    $c('.dp').onchange=()=>{h.depozit_id=$c('.dp').value;sh();};$c('.nf').onchange=()=>{h.nr_factura=$c('.nf').value.trim();sh();};$c('.ob').onchange=()=>{h.observatii=$c('.ob').value.trim();sh();};
    const refresh=()=>{$c('.sm').textContent=sumar(h);};
    const arata=()=>{$c('.er').textContent='';box.hidden=!open.has(h.id);if(open.has(h.id)){if(fin())box.innerHTML='<span class="mut">Intrarea este înregistrată în stoc. Pentru modificări apăsați „Redeschide” (merge numai dacă marfa din aceste loturi nu a fost folosită).</span>';else corp(h,box,refresh,sh,gI,sI);}eti2();};
    $c('[data-a=op]').onclick=()=>{if(open.has(h.id))open.delete(h.id);else open.add(h.id);arata();};
    $c('[data-a=fin]').onclick=async()=>{$c('.er').textContent='';try{if(!fin()){if(!h.depozit_id){h.depozit_id=dImpl();$c('.dp').value=h.depozit_id;}await save('IntrariAnimale',h);await call('animalePosteaza',{intrare_id:h.id});open.delete(h.id);}else await call('animaleStorneaza',{intrare_id:h.id});await load();draw();}catch(e){$c('.er').textContent=e.message;}};
    $c('[data-a=del]').onclick=async()=>{if(fin()){$c('.er').textContent='Intrarea este în stoc. Redeschideți-o mai întâi.';return;}if(!confirm('Ștergeți intrarea (intrarea '+k+') cu toate liniile?'))return;try{for(const l of ln(h)){await del('IntrariAnimaleLinii',l.id);IL.splice(IL.indexOf(l),1);}await del('IntrariAnimale',h.id);IA.splice(IA.indexOf(h),1);draw();}catch(e){$c('.er').textContent=e.message;}};
    if(!fin()&&!open.has(h.id)&&!c._i){open.add(h.id);c._i=1;}arata();return c;}
  // ===== conținutul unei intrări =====
  function corp(h,box,refresh,sh,gI,sI){box.innerHTML='';const T=tipuri();
    if(!T.length)box.innerHTML='<div class="err">Nu există articole de tip animal. În Admin › Articole setați „mod_receptie” = ANIMAL_4_PARTI (Manzat, Superioara, Vita) sau ANIMAL_BUCATI (Oaie, Oaie slab, Miel).</div>';
    T.forEach(t=>{const sec=document.createElement('div');sec.className='mt';const car=t.mod_receptie==='ANIMAL_4_PARTI',mine=l=>l.tip===(car?'animal':'bucati')&&String(l.articol_id)===String(t.id)&&String(l.intrare)===String(h.id);
      sec.innerHTML='<div class="hd"><b></b><span class="mut st"></span><button class="btn s p" type="button">'+(car?'+ Animal':'+ Rând')+'</button></div><div class="bar" style="font-size:12px"><span class="mut">Doar pentru acest tip (gol = ca la intrare):</span><label>Lot<input class="tl" style="width:110px"></label><label>Producție<input type="date" class="tp"></label><label>Expirare<input type="date" class="te"></label></div><div class="sc"><table class="tb ed"></table></div>';sec.querySelector('b').textContent=t.denumire+(car?' (4 bucăți / animal)':' (număr + kg total)');
      {const io=gI()[t.id]||{};[['.tl','lf'],['.tp','pr'],['.te','ex']].forEach(([q,k])=>{const x=sec.querySelector(q);x.value=io[k]||'';x.onchange=()=>{const o=gI();o[t.id]=Object.assign({},o[t.id]||{},{[k]:x.value.trim()});sI(o);sh();};});}
      const tb=sec.querySelector('table'),st=sec.querySelector('.st'),rows=()=>IL.filter(mine).sort((a,b)=>car?indLitera(a.cod)-indLitera(b.cod):(+a.ordine||0)-(+b.ordine||0));
      const tot=()=>{const r=rows();st.textContent=car?r2(r.reduce((s,l)=>s+nrParti(l)/4,0))+' animale · '+r2(r.reduce((s,l)=>s+kgAnimal(l),0))+' kg':r2(r.reduce((s,l)=>s+(+l.nr||0),0))+' buc · '+r2(r.reduce((s,l)=>s+(+l.kg||0),0))+' kg';refresh();};
      const nou=()=>({id:uid(),intrare:h.id,tip:car?'animal':'bucati',grup:t.denumire,articol_id:t.id,cod:car?urm(t):'',p1:'',p2:'',p3:'',p4:'',nr:'',kg:'',nota:'',ordine:Date.now(),lot_id:''});
      const dr=()=>{
        if(car){tb.innerHTML='<thead><tr><th>Cod</th><th class="r" data-s>Pulpa 1</th><th class="r" data-s>Piept 1</th><th class="r" data-s>Pulpa 2</th><th class="r" data-s>Piept 2</th><th class="r" data-s>Total kg</th><th class="r" data-s>Animal</th><th class="n"></th></tr></thead><tbody></tbody>';
          rows().forEach(l=>{const tr=document.createElement('tr');tr.innerHTML='<td><input style="width:58px;text-transform:uppercase"></td>'+PARTI.map(()=>'<td class="r"><input inputmode="decimal" style="width:80px;text-align:right"></td>').join('')+'<td class="r"></td><td class="r"></td><td class="n"><button class="x" type="button" title="Șterge animalul">✕</button></td>';const c=tr.children,ci=c[0].firstChild;ci.value=l.cod||'';
            const calc=()=>{c[5].textContent=kgAnimal(l)?r2(kgAnimal(l)):'';c[6].textContent=nrParti(l)?nrParti(l)/4:'';PARTI.forEach((p,i)=>{c[i+1].firstChild.placeholder=(l.cod||'')+(i+1);});};
            PARTI.forEach((p,i)=>{const x=c[i+1].firstChild;x.value=l[p]??'';x.onchange=()=>{const v=expr(x.value);if(Number.isNaN(v)){x.value=l[p]??'';return;}l[p]=v===null?'':v;x.value=l[p];l.kg=kgAnimal(l)||'';calc();saveL(l);tot();};});
            ci.onchange=()=>{l.cod=ci.value.trim().toUpperCase();ci.value=l.cod;calc();saveL(l);};calc();
            c[7].firstChild.onclick=async()=>{if(!confirm('Ștergeți animalul '+(l.cod||'')+'?'))return;try{await del('IntrariAnimaleLinii',l.id);IL.splice(IL.indexOf(l),1);dr();tot();}catch(e){alert(e.message);}};tb.tBodies[0].append(tr);});}
        else{tb.innerHTML='<thead><tr><th class="n">#</th><th class="r" data-s>Nr. bucăți</th><th class="r" data-s>Kg total</th><th class="n"></th></tr></thead><tbody></tbody>';
          rows().forEach((l,i)=>{const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td class="r"><input inputmode="decimal" style="width:90px;text-align:right"></td><td class="r"><input inputmode="decimal" style="width:100px;text-align:right"></td><td class="n"><button class="x" type="button" title="Șterge rândul">✕</button></td>';const c=tr.children;c[0].textContent=i+1;
            [['nr',1],['kg',2]].forEach(([k,j])=>{const x=c[j].firstChild;x.value=l[k]??'';x.onchange=()=>{const v=expr(x.value);if(Number.isNaN(v)){x.value=l[k]??'';return;}l[k]=v===null?'':v;x.value=l[k];saveL(l);tot();};});
            c[3].firstChild.onclick=async()=>{try{await del('IntrariAnimaleLinii',l.id);IL.splice(IL.indexOf(l),1);dr();tot();}catch(e){alert(e.message);}};tb.tBodies[0].append(tr);});}};
      sec.querySelector('button').onclick=async()=>{const l=nou();try{await save('IntrariAnimaleLinii',l);IL.push(l);dr();tot();const x=tb.tBodies[0].lastChild;if(x)x.children[1].firstChild.focus();}catch(e){alert(e.message);}};
      dr();tot();box.append(sec);});
    // produse prelucrate (articol din catalog + kg)
    const sec=document.createElement('div');sec.className='mt';sec.innerHTML='<div class="hd"><b>Produse prelucrate (kg)</b><span class="mut st"></span><button class="btn s p" type="button">+ Rând</button></div><div class="sc"><table class="tb ed"></table></div>';const tb=sec.querySelector('table'),st=sec.querySelector('.st');
    const rows=()=>IL.filter(l=>l.tip==='produs'&&String(l.intrare)===String(h.id));const tot=()=>{st.textContent=r2(rows().reduce((s,l)=>s+(+l.kg||0),0))+' kg';refresh();};
    const dr=()=>{tb.innerHTML='<thead><tr><th class="n">#</th><th>Produs (din catalog)</th><th class="r" data-s>Kg</th><th>Observații</th><th class="n"></th></tr></thead><tbody></tbody>';
      rows().forEach((l,i)=>{const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td style="min-width:240px"></td><td class="r"><input inputmode="decimal" style="width:100px;text-align:right"></td><td><input style="min-width:180px"></td><td class="n"><button class="x" type="button" title="Șterge rândul">✕</button></td>';const c=tr.children;c[0].textContent=i+1;
        const a0=AR.find(a=>String(a.id)===String(l.articol_id)),cbp=combo(c[1],{items:prod(),text:eti,placeholder:'căutați produsul…',onPick:a=>{l.articol_id=a.id;l.grup=a.denumire;saveL(l);}}),kg=c[2].firstChild,nt=c[3].firstChild;if(a0)c[1].querySelector('input').value=eti(a0);kg.value=l.kg??'';nt.value=l.nota||'';
        
        kg.onchange=()=>{const v=expr(kg.value);if(Number.isNaN(v)){kg.value=l.kg??'';return;}l.kg=v===null?'':v;kg.value=l.kg;saveL(l);tot();};nt.onchange=()=>{l.nota=nt.value.trim();saveL(l);};
        c[4].firstChild.onclick=async()=>{try{await del('IntrariAnimaleLinii',l.id);IL.splice(IL.indexOf(l),1);dr();tot();}catch(e){alert(e.message);}};tb.tBodies[0].append(tr);});};
    sec.querySelector('button').onclick=async()=>{const l={id:uid(),intrare:h.id,tip:'produs',grup:'',articol_id:'',cod:'',p1:'',p2:'',p3:'',p4:'',nr:'',kg:'',nota:'',ordine:Date.now(),lot_id:''};try{await save('IntrariAnimaleLinii',l);IL.push(l);dr();tot();const x=tb.tBodies[0].lastChild;if(x)x.children[1].firstChild.focus();}catch(e){alert(e.message);}};
    dr();tot();box.append(sec);}
  $('nou').onclick=async()=>{if(!cur){alert('Alegeți mai întâi furnizorul (doar cei cu „carcas”).');return;}
    const h={id:'I'+Date.now().toString(36),data:$('d').value||today(),furnizor:cur.nume,furnizor_id:cur.id,depozit_id:dImpl(),nr_factura:'',observatii:'',stare:'draft',creat:new Date().toISOString().slice(0,19).replace('T',' '),utilizator:u.utilizator,finalizat:''};
    try{await save('IntrariAnimale',h);IA.push(h);open.add(h.id);draw();}catch(e){alert(e.message);}};
  $('d').onchange=draw;draw();}
