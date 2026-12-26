import{list,save,del}from'../../js/api.js';
import{today,nd,uid}from'../../js/utile.js';
import{expr}from'../../js/transari_calc.js';
import{combo}from'../../js/cautare.js';
import{normName}from'../../js/locatii.js';
import{esteCarcas,litera,indLitera,PARTI,nrParti,kgAnimal,nrAnimale}from'../../js/furnizori.js';
const r2=v=>+(+v).toFixed(2);
export async function render(el,u){
  let IA,IL,FU,TA,PCA;
  try{[IA,IL,FU,TA,PCA]=(await Promise.all(['IntrariAnimale','IntrariAnimaleLinii','Furnizori','TipuriAnimale','ProduseCarcasa'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Intrare animale</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Intrare animale</h2><div class="glass pnl"><div class="bar"><label>Data<input type="date" id="d"></label><label class="gr">Furnizor (carcas)<div id="cf"></div></label><button class="btn p" id="nou" type="button">+ Intrare nouă</button></div><p class="mut">Fiecare intrare este separată (un furnizor poate veni de mai multe ori pe zi). Introduceți greutățile, verificați, apoi apăsați „Înregistrează final”. 4 bucăți = 1 animal; 2 bucăți = 0,5; 1 bucată = 0,25. Codul animalului (A, B, C…) continuă pe tot parcursul zilei, separat pentru fiecare tip.</p></div><div id="lst"></div><datalist id="pcl"></datalist>';
  const $=i=>el.querySelector('#'+i),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let date=today(),cur=null;const open=new Set(),tm={};$('d').value=date;$('pcl').innerHTML=PCA.map(x=>'<option value="'+esc(x.nume)+'">').join('');
  const sup=()=>FU.filter(f=>esteCarcas(f.carcas)),tipuri=()=>TA.slice().sort((a,b)=>(+a.ordine||99)-(+b.ordine||99));
  const cf=combo($('cf'),{items:sup(),text:x=>x.nume,placeholder:sup().length?'Alegeți furnizorul…':'Niciun furnizor cu „carcas” (bifați în Comenzi materii prime › Furnizor nou sau Admin › Furnizori)',onPick:x=>cur=x});
  const ln=h=>IL.filter(l=>String(l.intrare)===String(h.id));
  const saveL=l=>{clearTimeout(tm[l.id]);tm[l.id]=setTimeout(async()=>{try{await save('IntrariAnimaleLinii',l);}catch(e){alert(e.message);}},350);};
  const urm=tip=>{const ids=new Set(IA.filter(h=>nd(h.data)===date).map(h=>String(h.id)));let mx=-1;IL.forEach(l=>{if(l.tip==='animal'&&ids.has(String(l.intrare))&&normName(l.grup)===normName(tip))mx=Math.max(mx,indLitera(l.cod));});return litera(mx+1);};
  const sumar=h=>{const L=ln(h),p=[];tipuri().forEach(t=>{const m=L.filter(l=>(l.tip==='animal'||l.tip==='bucati')&&normName(l.grup)===normName(t.nume));if(!m.length)return;const n=m.reduce((s,l)=>s+nrAnimale(l),0),kg=m.reduce((s,l)=>s+(l.tip==='animal'?kgAnimal(l):(+l.kg||0)),0);p.push(t.nume+' '+r2(n)+' '+(t.mod==='carcasa'?'animale':'buc')+' · '+r2(kg)+' kg');});
    const pk=L.filter(l=>l.tip==='produs').reduce((s,l)=>s+(+l.kg||0),0);if(pk)p.push('Produse prelucrate '+r2(pk)+' kg');return p.join('  |  ')||'Nicio linie încă';};
  function draw(){const lst=$('lst');lst.innerHTML='';date=$('d').value||today();const D=IA.filter(h=>nd(h.data)===date).sort((a,b)=>String(a.creat).localeCompare(String(b.creat)));
    if(!D.length)lst.innerHTML='<div class="glass pnl mt"><span class="mut">Nicio intrare la data aleasă. Alegeți furnizorul și apăsați „+ Intrare nouă”.</span></div>';
    D.forEach(h=>lst.append(card(h,D)));}
  function card(h,D){const c=document.createElement('div');c.className='glass pnl mt';c.dataset.mid='i:'+h.id;const k=D.filter(x=>normName(x.furnizor)===normName(h.furnizor)).indexOf(h)+1;
    c.innerHTML='<div class="hd"><b></b><span class="tag"></span></div><p class="mut sm"></p><div class="bar"><label>Nr. factură<input class="nf" style="width:150px"></label><label class="gr">Observații<input class="ob"></label><button class="btn" data-a="op" type="button"></button><button class="btn p" data-a="fin" type="button"></button><button class="btn d" data-a="del" type="button">Șterge</button></div><div class="cor mt" hidden></div>';
    const $c=s=>c.querySelector(s),box=$c('.cor');$c('b').textContent=h.furnizor+' · intrarea '+k;
    const eti=()=>{const f=h.stare==='final';const t=$c('.tag');t.textContent=f?'Final':'Provizoriu';t.className='tag'+(f?' ok':'');$c('[data-a=fin]').textContent=f?'Redeschide':'Înregistrează final';$c('[data-a=op]').textContent=open.has(h.id)?'Ascunde':'Deschide';$c('.sm').textContent=sumar(h);};
    $c('.nf').value=h.nr_factura||'';$c('.ob').value=h.observatii||'';eti();
    const sh=async()=>{try{await save('IntrariAnimale',h);}catch(e){alert(e.message);}};
    $c('.nf').onchange=()=>{h.nr_factura=$c('.nf').value.trim();sh();};$c('.ob').onchange=()=>{h.observatii=$c('.ob').value.trim();sh();};
    const refresh=()=>{$c('.sm').textContent=sumar(h);};
    const arata=()=>{box.hidden=!open.has(h.id);if(open.has(h.id))corp(h,box,refresh);eti();};
    $c('[data-a=op]').onclick=()=>{if(open.has(h.id))open.delete(h.id);else open.add(h.id);arata();};
    $c('[data-a=fin]').onclick=async()=>{const f=h.stare==='final';if(!f){const n=ln(h).length;if(!n&&!confirm('Intrarea nu are nicio linie. O înregistrați final oricum?'))return;}h.stare=f?'draft':'final';h.finalizat=f?'':new Date().toISOString().slice(0,19).replace('T',' ');await sh();if(h.stare==='final')open.delete(h.id);arata();};
    $c('[data-a=del]').onclick=async()=>{if(!confirm('Ștergeți intrarea '+h.furnizor+' (intrarea '+k+') cu toate liniile?'))return;try{for(const l of ln(h)){await del('IntrariAnimaleLinii',l.id);IL.splice(IL.indexOf(l),1);}await del('IntrariAnimale',h.id);IA.splice(IA.indexOf(h),1);draw();}catch(e){alert(e.message);}};
    if(h.stare!=='final'&&!open.has(h.id)&&!c._i){open.add(h.id);c._i=1;}arata();return c;}
  // ===== conținutul unei intrări =====
  function corp(h,box,refresh){box.innerHTML='';
    tipuri().forEach(t=>{const sec=document.createElement('div');sec.className='mt';
      if(t.mod==='carcasa'){sec.innerHTML='<div class="hd"><b></b><span class="mut st"></span><button class="btn s p" type="button">+ Animal</button></div><div class="sc"><table class="tb ed"></table></div>';
        sec.querySelector('b').textContent=t.nume+' (4 bucăți / animal)';const tb=sec.querySelector('table'),st=sec.querySelector('.st');
        const rows=()=>ln(h).filter(l=>l.tip==='animal'&&normName(l.grup)===normName(t.nume)).sort((a,b)=>indLitera(a.cod)-indLitera(b.cod));
        const tot=()=>{const r=rows();st.textContent=r2(r.reduce((s,l)=>s+nrParti(l)/4,0))+' animale · '+r2(r.reduce((s,l)=>s+kgAnimal(l),0))+' kg';refresh();};
        const dr=()=>{tb.innerHTML='<thead><tr><th>Cod</th><th class="r" data-s>Pulpa 1</th><th class="r" data-s>Piept 1</th><th class="r" data-s>Pulpa 2</th><th class="r" data-s>Piept 2</th><th class="r" data-s>Total kg</th><th class="r" data-s>Animal</th><th class="n"></th></tr></thead><tbody></tbody>';
          rows().forEach(l=>{const tr=document.createElement('tr');tr.innerHTML='<td><input style="width:58px;text-transform:uppercase"></td>'+PARTI.map(()=>'<td class="r"><input inputmode="decimal" style="width:80px;text-align:right"></td>').join('')+'<td class="r"></td><td class="r"></td><td class="n"><button class="x" type="button" title="Șterge animalul">✕</button></td>';const c=tr.children,ci=c[0].firstChild;ci.value=l.cod||'';
            const calc=()=>{c[5].textContent=kgAnimal(l)?r2(kgAnimal(l)):'';c[6].textContent=nrParti(l)?nrParti(l)/4:'';PARTI.forEach((p,i)=>{c[i+1].firstChild.placeholder=(l.cod||'')+(i+1);});};
            PARTI.forEach((p,i)=>{const x=c[i+1].firstChild;x.value=l[p]??'';x.onchange=()=>{const v=expr(x.value);if(Number.isNaN(v)){x.value=l[p]??'';return;}l[p]=v===null?'':v;x.value=l[p];l.kg=kgAnimal(l)||'';calc();saveL(l);tot();};});
            ci.onchange=()=>{l.cod=ci.value.trim().toUpperCase();ci.value=l.cod;calc();saveL(l);};calc();
            c[7].firstChild.onclick=async()=>{if(!confirm('Ștergeți animalul '+(l.cod||'')+'?'))return;try{await del('IntrariAnimaleLinii',l.id);IL.splice(IL.indexOf(l),1);dr();tot();}catch(e){alert(e.message);}};tb.tBodies[0].append(tr);});};
        sec.querySelector('button').onclick=async()=>{const l={id:uid(),intrare:h.id,tip:'animal',grup:t.nume,cod:urm(t.nume),p1:'',p2:'',p3:'',p4:'',nr:'',kg:'',nota:'',ordine:Date.now()};try{await save('IntrariAnimaleLinii',l);IL.push(l);dr();tot();const x=tb.tBodies[0].lastChild;if(x)x.children[1].firstChild.focus();}catch(e){alert(e.message);}};
        dr();tot();}
      else{sec.innerHTML='<div class="hd"><b></b><span class="mut st"></span><button class="btn s p" type="button">+ Rând</button></div><div class="sc"><table class="tb ed"></table></div>';sec.querySelector('b').textContent=t.nume+' (număr + kg total)';const tb=sec.querySelector('table'),st=sec.querySelector('.st');
        const rows=()=>ln(h).filter(l=>l.tip==='bucati'&&normName(l.grup)===normName(t.nume));
        const tot=()=>{const r=rows();st.textContent=r2(r.reduce((s,l)=>s+(+l.nr||0),0))+' buc · '+r2(r.reduce((s,l)=>s+(+l.kg||0),0))+' kg';refresh();};
        const dr=()=>{tb.innerHTML='<thead><tr><th class="n">#</th><th class="r" data-s>Nr. bucăți</th><th class="r" data-s>Kg total</th><th class="n"></th></tr></thead><tbody></tbody>';
          rows().forEach((l,i)=>{const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td class="r"><input inputmode="decimal" style="width:90px;text-align:right"></td><td class="r"><input inputmode="decimal" style="width:100px;text-align:right"></td><td class="n"><button class="x" type="button" title="Șterge rândul">✕</button></td>';const c=tr.children;c[0].textContent=i+1;
            [['nr',1],['kg',2]].forEach(([k,j])=>{const x=c[j].firstChild;x.value=l[k]??'';x.onchange=()=>{const v=expr(x.value);if(Number.isNaN(v)){x.value=l[k]??'';return;}l[k]=v===null?'':v;x.value=l[k];saveL(l);tot();};});
            c[3].firstChild.onclick=async()=>{try{await del('IntrariAnimaleLinii',l.id);IL.splice(IL.indexOf(l),1);dr();tot();}catch(e){alert(e.message);}};tb.tBodies[0].append(tr);});};
        sec.querySelector('button').onclick=async()=>{const l={id:uid(),intrare:h.id,tip:'bucati',grup:t.nume,cod:'',p1:'',p2:'',p3:'',p4:'',nr:'',kg:'',nota:'',ordine:Date.now()};try{await save('IntrariAnimaleLinii',l);IL.push(l);dr();tot();const x=tb.tBodies[0].lastChild;if(x)x.children[1].firstChild.focus();}catch(e){alert(e.message);}};
        dr();tot();}
      box.append(sec);});
    // produse prelucrate (nume + kg)
    const sec=document.createElement('div');sec.className='mt';sec.innerHTML='<div class="hd"><b>Produse prelucrate (kg)</b><span class="mut st"></span><button class="btn s p" type="button">+ Rând</button></div><div class="sc"><table class="tb ed"></table></div>';const tb=sec.querySelector('table'),st=sec.querySelector('.st');
    const rows=()=>ln(h).filter(l=>l.tip==='produs');const tot=()=>{st.textContent=r2(rows().reduce((s,l)=>s+(+l.kg||0),0))+' kg';refresh();};
    const dr=()=>{tb.innerHTML='<thead><tr><th class="n">#</th><th>Produs</th><th class="r" data-s>Kg</th><th>Observații</th><th class="n"></th></tr></thead><tbody></tbody>';
      rows().forEach((l,i)=>{const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td><input list="pcl" style="min-width:220px" placeholder="nume produs (ex. PULPA VITA)"></td><td class="r"><input inputmode="decimal" style="width:100px;text-align:right"></td><td><input style="min-width:180px"></td><td class="n"><button class="x" type="button" title="Șterge rândul">✕</button></td>';const c=tr.children;c[0].textContent=i+1;
        const pn=c[1].firstChild,kg=c[2].firstChild,nt=c[3].firstChild;pn.value=l.grup||'';kg.value=l.kg??'';nt.value=l.nota||'';
        pn.onchange=()=>{l.grup=pn.value.trim();saveL(l);};kg.onchange=()=>{const v=expr(kg.value);if(Number.isNaN(v)){kg.value=l.kg??'';return;}l.kg=v===null?'':v;kg.value=l.kg;saveL(l);tot();};nt.onchange=()=>{l.nota=nt.value.trim();saveL(l);};
        c[4].firstChild.onclick=async()=>{try{await del('IntrariAnimaleLinii',l.id);IL.splice(IL.indexOf(l),1);dr();tot();}catch(e){alert(e.message);}};tb.tBodies[0].append(tr);});};
    sec.querySelector('button').onclick=async()=>{const l={id:uid(),intrare:h.id,tip:'produs',grup:'',cod:'',p1:'',p2:'',p3:'',p4:'',nr:'',kg:'',nota:'',ordine:Date.now()};try{await save('IntrariAnimaleLinii',l);IL.push(l);dr();tot();const x=tb.tBodies[0].lastChild;if(x)x.children[1].firstChild.focus();}catch(e){alert(e.message);}};
    dr();tot();box.append(sec);}
  $('nou').onclick=async()=>{if(!cur){alert('Alegeți mai întâi furnizorul (doar cei cu „carcas”).');return;}
    const h={id:'I'+Date.now().toString(36),data:$('d').value||today(),furnizor:cur.nume,nr_factura:'',observatii:'',stare:'draft',creat:new Date().toISOString().slice(0,19).replace('T',' '),utilizator:u.utilizator,finalizat:''};
    try{await save('IntrariAnimale',h);IA.push(h);open.add(h.id);draw();}catch(e){alert(e.message);}};
  $('d').onchange=draw;draw();}
