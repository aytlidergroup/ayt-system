import{call}from'../../js/api.js';
import{leaflet,incarcaLoc,normCity,coords,modalNav,modal,viewerPoza,fotoLoc,comprima,coordDinLink,peste}from'../../js/locatii.js';
export async function render(el,u){
  if(window._hm){try{window._hm.remove();}catch(e){}window._hm=null;}
  let L,D;try{L=await leaflet();D=await incarcaLoc(true);}
  catch(e){el.innerHTML='<h2>Hartă & locații</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — copiați foaia LOCATION în acest Google Sheet, rulați setup() și faceți New version.';return;}
  let S=D.data||[],CO=D.cityOptions||[],sel=null,ck=null,pins={},bub=[];const can=peste(u,'LOCATION');
  el.innerHTML='<h2>Hartă & locații</h2><div class="lm"><div class="glass pnl lms"><div class="bar"><button class="btn s" id="bk" hidden>‹ Înapoi</button><label class="gr"><input type="search" id="q" placeholder="Caută magazin…"></label><button class="btn s" id="rl">↻</button></div><div class="bar mt"><b id="ct" class="gr"></b><span class="mut" id="tt"></span></div><div id="ls" class="lsl"></div></div><div class="glass lmp"><div id="hm"></div><button class="btn s lmg" id="me" title="Locația mea">🎯</button></div></div>';
  const $=i=>el.querySelector('#'+i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const map=L.map($('hm')).setView([45.94,24.97],7);window._hm=map;
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map).getContainer().classList.add('osm');setTimeout(()=>map.invalidateSize(),250);
  const pin=s=>L.divIcon({className:'pin'+(s?' sel':''),html:'<i></i>',iconSize:[26,26],iconAnchor:[13,26]});
  const fit=c=>{if(c.length)map.fitBounds(L.latLngBounds(c),{padding:[40,40],maxZoom:c.length===1?16:15});};
  function draw(){const q=$('q').value.trim().toLowerCase(),inC=ck!==null;$('bk').hidden=!inC;Object.values(pins).forEach(m=>map.removeLayer(m));pins={};bub.forEach(b=>map.removeLayer(b));bub=[];const ls=$('ls');
    if(!inC&&!q){const g=new Map();S.forEach(s=>{const k=normCity(s.region||''),x=g.get(k)||{n:(s.region||'').trim(),c:0,p:[]};x.c++;const c=coords(s);if(c)x.p.push(c);g.set(k,x);});
      const E=[...g.entries()].sort((a,b)=>!a[0]?1:!b[0]?-1:a[0].localeCompare(b[0],'ro'));$('ct').textContent=E.length+' orașe';$('tt').textContent=S.length+' magazine';
      ls.innerHTML=E.map(([k,x])=>'<div class="cty" data-k="'+esc(k)+'"><div class="ico">'+esc((x.n||'?').charAt(0).toUpperCase())+'</div><div class="meta"><b>'+esc(x.n||'Fără oraș')+'</b><small>'+x.c+' magazine</small></div><span>›</span></div>').join('')||'<p class="mut">Nu s-au găsit magazine.</p>';
      E.forEach(([k,x])=>{if(!x.p.length)return;const la=x.p.reduce((a,p)=>a+p[0],0)/x.p.length,lo=x.p.reduce((a,p)=>a+p[1],0)/x.p.length;bub.push(L.marker([la,lo],{icon:L.divIcon({className:'',html:'<div class="cbub">'+x.c+'</div>',iconSize:[38,38]})}).addTo(map).on('click',()=>{ck=k;sel=null;$('q').value='';draw();}));});
      const all=S.map(coords).filter(Boolean);fit(all);return;}
    const f=S.filter(s=>(!q||String(s.name||'').toLowerCase().includes(q))&&(!inC||normCity(s.region||'')===ck));
    const smp=S.find(s=>normCity(s.region||'')===ck);$('ct').textContent=inC?((smp&&smp.region)||'Fără oraș'):'Rezultate';$('tt').textContent=f.length+' magazine';
    ls.innerHTML=f.map(s=>{const c=coords(s);return '<div class="lcard'+(s.rowIndex===sel?' active':'')+'" data-r="'+s.rowIndex+'"><div class="row1"><div class="ico">'+esc(String(s.name||'?').trim().charAt(0).toUpperCase())+'</div><div class="meta"><b>'+esc(s.name||'Fără nume')+'</b><small>'+(!inC&&s.region?esc(s.region)+' ':'')+(c?'':'<span class="nolo">Fără locație</span>')+'</small></div>'+((s.detali||s.photo)?'<button class="x" data-i="'+s.rowIndex+'" title="Detalii">❗</button>':'')+'</div><div class="inf" hidden></div><div class="acts"><button class="btn s p" data-go="'+s.rowIndex+'"'+(c?'':' disabled')+'>🧭 Navighează</button>'+(can?'<button class="btn s" data-ed="'+s.rowIndex+'">✏️ Editează</button>':'')+'</div></div>';}).join('')||'<p class="mut">Niciun magazin nu se potrivește.</p>';
    const v=[];f.forEach(s=>{const c=coords(s);if(!c)return;v.push(c);pins[s.rowIndex]=L.marker(c,{icon:pin(s.rowIndex===sel)}).addTo(map).on('click',()=>select(s.rowIndex,true));});fit(v);}
  function select(r,fp){const s=S.find(x=>x.rowIndex===r);if(!s)return;sel=r;Object.entries(pins).forEach(([k,m])=>m.setIcon(pin(+k===r)));el.querySelectorAll('.lcard').forEach(c=>c.classList.toggle('active',+c.dataset.r===r));
    const c=coords(s);if(c)map.setView(c,Math.max(map.getZoom(),15));if(fp){const cd=el.querySelector('.lcard[data-r="'+r+'"]');if(cd)cd.scrollIntoView({block:'nearest',behavior:'smooth'});}}
  $('ls').addEventListener('click',async e=>{const cy=e.target.closest('.cty');if(cy){ck=cy.dataset.k;sel=null;$('q').value='';draw();return;}
    const go=e.target.closest('[data-go]');if(go){const s=S.find(x=>x.rowIndex===+go.dataset.go);const c=s&&coords(s);if(c)modalNav(s.name,c);return;}
    const ed=e.target.closest('[data-ed]');if(ed){openEdit(+ed.dataset.ed);return;}
    const inf=e.target.closest('[data-i]');if(inf){const cd=inf.closest('.lcard'),b=cd.querySelector('.inf'),s=S.find(x=>x.rowIndex===+inf.dataset.i);
      if(!b.hidden){b.hidden=true;return;}b.hidden=false;b.innerHTML='<b>📝 Detalii</b><div class="itx"></div><div class="ifo"></div>';b.querySelector('.itx').textContent=s.detali||'';
      if(s.photo){b.querySelector('.ifo').textContent='Se încarcă poza…';try{const p=await fotoLoc(s.rowIndex);const im=document.createElement('img');im.className='ifoto';im.src=p;im.onclick=()=>viewerPoza(p);b.querySelector('.ifo').textContent='';b.querySelector('.ifo').append(im);}catch(x){b.querySelector('.ifo').textContent='Poza nu s-a putut încărca.';}}return;}
    const cd=e.target.closest('.lcard');if(cd)select(+cd.dataset.r);});
  $('bk').onclick=()=>{ck=null;sel=null;draw();};$('q').oninput=draw;
  $('rl').onclick=async()=>{try{D=await incarcaLoc(true);S=D.data||[];CO=D.cityOptions||[];draw();}catch(e){alert(e.message);}};
  $('me').onclick=()=>{if(!navigator.geolocation)return alert('GPS indisponibil');navigator.geolocation.getCurrentPosition(p=>{const ll=[p.coords.latitude,p.coords.longitude];L.marker(ll,{icon:L.divIcon({className:'',html:'<div class="me"></div>',iconSize:[16,16]}),interactive:false}).addTo(map);map.setView(ll,15);},er=>alert('GPS: '+er.message),{enableHighAccuracy:true,timeout:15000});};
  // ===== editare: oraș, detalii, poză, coordonate =====
  function openEdit(r){const s=S.find(x=>x.rowIndex===r);if(!s)return;const c0=coords(s),city0=(s.region||'').trim(),det0=String(s.detali||'').trim();
    let loc=c0?{lat:c0[0].toFixed(7),lng:c0[1].toFixed(7),link:s.mapAddress||'https://www.google.com/maps?q='+c0[0]+','+c0[1]}:null,photo,locCh=false,phCh=false,cur='';
    const opts=[...CO];if(city0&&!opts.some(o=>normCity(o)===normCity(city0)))opts.unshift(city0);
    const o=modal('<div class="dlg"><h3>Editează locația</h3><div class="fld"><label>Nume magazin</label><input id="e_n" disabled></div><div class="fld"><label>Oraș</label><select id="e_c"><option value="">— Fără oraș —</option>'+opts.map(x=>'<option>'+esc(x)+'</option>').join('')+'</select></div><div class="fld"><label>Detalii</label><textarea id="e_d" rows="4" placeholder="Detalii despre locație…"></textarea></div><div class="fld"><label>Poză livrare</label><div id="e_pw" hidden><img id="e_pi" class="ifoto" alt=""></div><div class="bar mt"><button class="btn s" id="e_tp" type="button">📷 Fă o poză</button><button class="btn s d" id="e_dp" type="button" hidden>🗑️ Șterge poza</button></div><input type="file" id="e_f" accept="image/*" capture="environment" hidden></div><div class="fld"><label>Link locație (Google Maps / Waze / Apple / coordonate)</label><div class="bar"><input id="e_l" class="gr" placeholder="Lipește linkul aici" autocomplete="off"><button class="btn s" id="e_pa" type="button">📋 Lipește</button></div></div><div class="msg mt" id="e_pv" hidden></div><button class="btn mt" style="width:100%" id="e_g" type="button">📍 Folosește locația mea acum</button><div class="bar mt"><button class="btn gr" id="e_x" type="button">Anulează</button><button class="btn p gr" id="e_s" type="button" disabled>Salvează</button></div></div>');
    const q=i=>o.querySelector('#'+i);q('e_n').value=s.name||'';q('e_c').value=opts.find(x=>normCity(x)===normCity(city0))||'';q('e_d').value=det0;
    const prv=(t,ok)=>{const m=q('e_pv');m.hidden=false;m.className='msg mt '+(ok?'ok':'');m.textContent=t;};if(loc)prv('Locația actuală: '+(+loc.lat).toFixed(5)+', '+(+loc.lng).toFixed(5),true);
    const ph=()=>{const has=!!cur;q('e_pw').hidden=!has;q('e_dp').hidden=!has;q('e_tp').textContent=has?'📷 Refă poza':'📷 Fă o poză';if(has)q('e_pi').src=cur;};
    if(s.photo)fotoLoc(r).then(p=>{if(!phCh){cur=p;ph();}}).catch(()=>{});
    const chk=()=>{q('e_s').disabled=!(locCh||phCh||q('e_d').value.trim()!==det0||normCity(q('e_c').value)!==normCity(city0));};
    q('e_c').onchange=chk;q('e_d').oninput=chk;q('e_x').onclick=()=>o.remove();
    q('e_tp').onclick=()=>q('e_f').click();q('e_dp').onclick=()=>{cur='';phCh=true;ph();chk();};
    q('e_f').onchange=async ev=>{const f=ev.target.files&&ev.target.files[0];if(!f)return;try{cur=await comprima(f);phCh=true;ph();chk();}catch(x){alert('Eroare la procesarea pozei');}};
    const setLoc=(la,lo,t)=>{loc={lat:la.toFixed(7),lng:lo.toFixed(7),link:'https://www.google.com/maps?q='+la+','+lo};locCh=true;prv(t+': '+la.toFixed(5)+', '+lo.toFixed(5),true);chk();};
    const proc=async v=>{v=v.trim();if(!v)return;prv('Se caută locația…',false);const c=await coordDinLink(v);if(!c){loc=c0?loc:null;prv('Nu am găsit coordonate în link.',false);return;}setLoc(c.lat,c.lng,'Locație găsită');};
    let t;q('e_l').oninput=e=>{clearTimeout(t);t=setTimeout(()=>proc(e.target.value),600);};
    q('e_pa').onclick=async()=>{try{const x=await navigator.clipboard.readText();q('e_l').value=x;proc(x);}catch(e){alert('Lipește manual în câmp');}};
    q('e_g').onclick=()=>{if(!navigator.geolocation)return alert('GPS indisponibil');prv('Se obține locația…',false);navigator.geolocation.getCurrentPosition(p=>setLoc(p.coords.latitude,p.coords.longitude,'Locația ta'),er=>prv('GPS: '+er.message,false),{enableHighAccuracy:true,timeout:20000});};
    q('e_s').onclick=async()=>{const d={rowIndex:r,number:s.number??'',name:s.name,address:s.address??'',mapAddress:loc?loc.link:(s.mapAddress??''),lng:loc?loc.lng:(c0?c0[1]:(s.lng??'')),lat:loc?loc.lat:(c0?c0[0]:(s.lat??'')),region:q('e_c').value.trim(),detali:q('e_d').value.trim()};
      if(phCh)d.photo=cur;q('e_s').disabled=true;q('e_s').textContent='Se salvează…';
      try{await call('locUpdate',{d});o.remove();sel=r;D=await incarcaLoc(true);S=D.data||[];CO=D.cityOptions||[];const ns=S.find(x=>x.rowIndex===r);ck=ns?normCity(ns.region||''):ck;draw();select(r);}
      catch(e){alert(e.message);q('e_s').textContent='Salvează';chk();}};}
  draw();}
