import{list,save,saveMany,del,call}from'../../js/api.js';
import{nd,today,parseUnit,kgBurger}from'../../js/utile.js';
import{mutabil}from'../../js/mutare.js';
import{incarcaLoc,normName,coords,modalNav,viewerPoza,fotoLoc}from'../../js/locatii.js';
export async function render(el,u){
  let P,O,SC,LV,OC;
  try{[P,O,SC,LV,OC]=(await Promise.all(['Produse','Comenzi','Scanari','Livrari','OrdineCurse'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Curse șoferi</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  let LOC={};try{(await incarcaLoc()).data.forEach(s=>{LOC[normName(s.name)]=s;});}catch(e){}   // locațiile din foaia LOCATION (potrivire după numele clientului)
  el.innerHTML='<h2>Curse șoferi</h2><div class="glass pnl"><div class="bar"><label>Data<input type="date" id="d"></label><button class="btn" id="rl">↻</button><span class="mut gr" id="st"></span></div><div class="seg mt" id="tabs"></div></div><div id="lst"></div>';
  const $=i=>el.querySelector('#'+i),PM=c=>P.find(x=>+x.cod===+c)||{};let drv=null;$('d').value=today();
  const date=()=>$('d').value,ofDay=()=>O.filter(o=>nd(o.data)===date()&&+o.cantitate>0);
  const drivers=()=>[...new Set(ofDay().map(o=>o.sofer||''))].sort();
  const done=(n,d)=>SC.some(s=>s.tip==='iesire'&&s.client===n&&nd(s.data)===date()&&(!s.sofer||s.sofer===d));
  const exited=(n,d)=>SC.filter(s=>s.tip==='iesire'&&s.client===n&&nd(s.data)===date()&&(!s.sofer||s.sofer===d));
  const lvId=(d,n)=>date()+'|'+d+'|'+n,livrat=(d,n)=>LV.find(x=>String(x.id)===lvId(d,n));
  const st=(t,bad)=>{$('st').textContent=t;$('st').style.color=bad?'var(--err)':'';};
  const clients=d=>{const ord={};OC.filter(x=>x.sofer===d).forEach(x=>ord[x.client]=+x.ordine||9999);return[...new Set(ofDay().filter(o=>(o.sofer||'')===d).map(o=>o.client))].sort((a,b)=>(ord[a]||9999)-(ord[b]||9999)||String(a).localeCompare(String(b)));};
  function tabs(){const ds=drivers();if(drv===null||!ds.includes(drv))drv=ds[0]??null;const t=$('tabs');t.innerHTML='';
    ds.forEach(d=>{const cs=clients(d),n=cs.filter(c=>done(c,d)).length,b=document.createElement('button');b.className='btn'+(d===drv?' on':'');b.textContent=(d||'(fără șofer)')+' · '+n+'/'+cs.length;b.onclick=()=>{drv=d;tabs();lista();};t.append(b);});
    if(!ds.length)t.innerHTML='<span class="mut">Nu există comenzi la data aleasă.</span>';}
  const linie=o=>{const x=parseUnit(o.unitate),p=PM(o.produs),q=+o.cantitate;let v;
    if(x.k==='doner')v=q+' buc · '+x.sz+' kg ('+(+(q*+x.sz).toFixed(2))+' kg)';else if(x.k==='burger')v=x.g+' g · '+q+' '+x.m+(x.m==='buc'?' ('+(+kgBurger(o).toFixed(2))+' kg)':'');else if(x.k==='kg')v=q+' kg';else v=q+' cutii';return[(o.produs+' · '+(p.denumire||'')),v];};
  function lista(){const lst=$('lst');lst.innerHTML='';if(drv===null)return;const cs=clients(drv);
    cs.forEach((n,i)=>{const c=document.createElement('div');c.className='glass pnl store';c.dataset.mid='c:'+n;const L=LOC[normName(n)],cc=L&&coords(L),ok=done(n,drv),lv=livrat(drv,n),ex=exited(n,drv);
      c.innerHTML='<div class="row1"><span class="idx"></span><div class="nm gr"></div>'+((L&&(L.detali||L.photo))?'<button class="x infb" title="Detalii client">❗</button>':'')+'<button class="x loc" title="Locație">📍</button><button class="x arr" title="Produse">▾</button></div><div class="bar mt"><span class="tag'+(ok?' ok':'')+'">'+(ok?'✅ Încărcat':'⏳ În așteptare')+'</span><span class="mut ex"></span><button class="btn s lv'+(lv?' p':'')+'">'+(lv?'🚚 Livrat ✓':'Livrat')+'</button></div><div class="inf" hidden></div><div class="prd" hidden></div>';
      c.querySelector('.idx').textContent=i+1;c.querySelector('.nm').textContent=n;c.querySelector('.ex').textContent=ex.length?ex.length+' cutii · '+(+ex.reduce((a,s)=>a+ +s.kg,0).toFixed(2))+' kg':'';
      const lb=c.querySelector('.loc');if(!cc){lb.disabled=true;lb.title='Locație indisponibilă';lb.style.opacity='.35';}else lb.onclick=()=>modalNav(n,cc);
      const pr=c.querySelector('.prd');const ll=ofDay().filter(o=>o.client===n&&(o.sofer||'')===drv);pr.innerHTML=ll.length?'<table class="tb"><tbody></tbody></table>':'<span class="mut">Niciun produs.</span>';
      ll.forEach(o=>{const[a,b]=linie(o),tr=document.createElement('tr');tr.innerHTML='<td></td><td class="r"></td>';tr.children[0].textContent=a;tr.children[1].textContent=b;pr.querySelector('tbody').append(tr);});
      c.querySelector('.arr').onclick=()=>{pr.hidden=!pr.hidden;};
      const ib=c.querySelector('.infb');if(ib&&L)ib.onclick=async()=>{const b=c.querySelector('.inf');if(!b.hidden){b.hidden=true;return;}b.hidden=false;b.innerHTML='<b>📝 Detalii client</b><div class="itx"></div><div class="ifo"></div>';b.querySelector('.itx').textContent=L.detali||'';
        if(L.photo){b.querySelector('.ifo').textContent='Se încarcă poza…';try{const p=await fotoLoc(L.rowIndex),im=document.createElement('img');im.className='ifoto';im.src=p;im.onclick=()=>viewerPoza(p);b.querySelector('.ifo').textContent='';b.querySelector('.ifo').append(im);}catch(e){b.querySelector('.ifo').textContent='Poza nu s-a putut încărca.';}}};
      c.querySelector('.lv').onclick=async()=>{const ex2=livrat(drv,n);try{if(ex2){await del('Livrari',ex2.id);LV.splice(LV.indexOf(ex2),1);}else{const r={id:lvId(drv,n),data:date(),sofer:drv,client:n,status:'Livrat',ora:new Date().toTimeString().slice(0,5),utilizator:u.utilizator};await save('Livrari',r);LV.push(r);}st('Salvat ✓');lista();}catch(e){st(e.message,1);}};
      lst.append(c);});
    mutabil([lst],{item:'.store',onEnd:async()=>{const names=[...lst.querySelectorAll('.store')].map(x=>x.dataset.mid.slice(2));lst.querySelectorAll('.idx').forEach((x,i)=>x.textContent=i+1);
      const rows=names.map((n,i)=>({id:drv+'|'+n,sofer:drv,client:n,ordine:i+1}));try{await saveMany('OrdineCurse',rows);rows.forEach(r=>{const ex=OC.find(x=>String(x.id)===r.id);if(ex)Object.assign(ex,r);else OC.push(r);});st('Ordinea clienților a fost salvată ✓');}catch(e){st('Eroare: '+e.message,1);}}});}
  $('d').onchange=()=>{drv=null;tabs();lista();};
  $('rl').onclick=async()=>{try{[O,SC,LV,OC]=(await Promise.all(['Comenzi','Scanari','Livrari','OrdineCurse'].map(list))).map(x=>x.rows);tabs();lista();st('Date actualizate');}catch(e){st(e.message,1);}};
  // ===== chat zilnic (mesajele se șterg la miezul nopții) =====
  const fab=document.createElement('button');fab.className='chat-fab';fab.type='button';fab.innerHTML='💬<span class="cb2" hidden></span>';
  const pn=document.createElement('div');pn.className='chat-panel glass';pn.innerHTML='<div class="hd"><b>💬 Chat azi</b><span class="mut">se șterge la 00:00</span><button class="x cl">✕</button></div><div class="cl2"></div><div class="bar"><input class="gr ci" maxlength="500" placeholder="Scrie un mesaj…" autocomplete="off"><button class="btn p cs" type="button">➤</button></div>';
  el.append(fab,pn);let msgs=[],open=false,seen=0,busy=false,day='';
  const crender=()=>{const n=open?0:msgs.filter(m=>m.id>seen&&m.sender!==u.utilizator).length,b=fab.querySelector('.cb2');b.textContent=n>9?'9+':n;b.hidden=!n;if(!open)return;if(msgs.length)seen=Math.max(seen,msgs[msgs.length-1].id);
    const l=pn.querySelector('.cl2'),near=l.scrollHeight-l.scrollTop-l.clientHeight<80;l.innerHTML='';if(!msgs.length)l.innerHTML='<p class="mut">Niciun mesaj azi</p>';
    msgs.forEach(m=>{const d=document.createElement('div');d.className='cm'+(m.sender===u.utilizator?' mine':'');d.innerHTML='<small></small><div class="ct"></div>';d.querySelector('small').textContent=(m.sender===u.utilizator?'':m.sender+' · ')+m.time;d.querySelector('.ct').textContent=m.text;l.append(d);});if(near)l.scrollTop=l.scrollHeight;};
  const poll=async f=>{if((busy&&!f)||document.hidden)return;busy=true;try{const since=msgs.length?msgs[msgs.length-1].id:0,d=await call('chatList',{since});if(day&&d.today!==day)msgs=[];day=d.today;const k=new Set(msgs.map(m=>m.id));d.messages.forEach(m=>{if(!k.has(m.id))msgs.push(m);});msgs.sort((a,b)=>a.id-b.id);crender();}catch(e){}finally{busy=false;}};
  const send=async()=>{const i=pn.querySelector('.ci'),t=i.value.trim();if(!t)return;try{await call('chatSend',{text:t});i.value='';await poll(true);open=true;crender();pn.querySelector('.cl2').scrollTop=1e9;}catch(e){st(e.message,1);}};
  const tg=()=>{open=!open;pn.classList.toggle('open',open);if(open){crender();poll(true);}else crender();};
  fab.onclick=tg;pn.querySelector('.cl').onclick=tg;pn.querySelector('.cs').onclick=send;pn.querySelector('.ci').onkeydown=e=>{if(e.key==='Enter')send();};
  const loop=()=>{if(!el.isConnected)return;poll().finally(()=>setTimeout(loop,open?3000:15000));};loop();
  tabs();lista();}
