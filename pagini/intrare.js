import{list,saveMany,del}from'../js/api.js';
import{parse,sizeOf}from'../js/cod_bare.js';
import{nd,today,beep,uid}from'../js/utile.js';
export async function render(el,u){
  const[P,S,SC]=(await Promise.all(['Produse','DimensiuniDoner','Scanari'].map(list))).map(x=>x.rows);
  el.innerHTML='<h2>Intrare</h2><div class="glass pnl"><div class="bar"><label>Data<input type="date" id="d"></label><span class="mut gr" id="st"></span><button class="btn s" id="un">Anulează ultima</button><button class="btn p s" id="sv">Salvează acum</button></div><input id="s" class="mt" placeholder="Scanați codul…" inputmode="none" autocomplete="off"><div class="msg mt" id="m"></div></div><div class="glass pnl mt"><b>Total pe produs</b><div class="sc mt"><table class="tb" id="t"></table></div></div><div class="glass pnl mt"><b>Ultimele scanări</b><div class="sc mt"><table class="tb" id="l"></table></div></div>';
  const $=i=>el.querySelector('#'+i),K='pend:intrare';let pend=[],busy=false,lc='',lt=0;
  try{pend=JSON.parse(localStorage.getItem(K)||'[]');}catch(e){}
  const store=()=>{try{localStorage.setItem(K,JSON.stringify(pend));}catch(e){}};
  $('d').value=today();
  const day=()=>[...SC.filter(s=>s.tip==='intrare'),...pend].filter(s=>nd(s.data)===$('d').value);
  function msg(t,ok){const m=$('m');m.className='msg mt '+(ok?'ok':'bad');m.textContent=t;beep(ok);}
  function draw(){const r=day(),g={};
    r.forEach(s=>{const p=P.find(x=>+x.cod===+s.produs)||{},sz=String(p.tip)==='doner'?sizeOf(+s.kg,S):'',k=s.produs+'|'+sz;(g[k]=g[k]||{n:p.denumire||s.produs,sz,b:0,kg:0});g[k].b++;g[k].kg+=+s.kg;});
    const t=$('t');t.innerHTML='<thead><tr><th>Produs</th><th>Dim.</th><th class="r">Buc</th><th class="r">Kg</th></tr></thead><tbody></tbody>';
    Object.values(g).sort((a,b)=>String(a.n).localeCompare(String(b.n))||a.sz-b.sz).forEach(x=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td class="r"></td><td class="r"></td>';const c=tr.children;c[0].textContent=x.n;c[1].textContent=x.sz?x.sz+' kg':'';c[2].textContent=x.b;c[3].textContent=+x.kg.toFixed(2);t.tBodies[0].append(tr);});
    const tr=document.createElement('tr');tr.innerHTML='<td><b>TOTAL</b></td><td></td><td class="r"></td><td class="r"></td>';tr.children[2].textContent=r.length;tr.children[3].textContent=+r.reduce((a,s)=>a+ +s.kg,0).toFixed(2);t.tBodies[0].append(tr);
    const l=$('l');l.innerHTML='<thead><tr><th>Produs</th><th class="r">Kg</th><th>Cod de bare</th></tr></thead><tbody></tbody>';
    r.slice(-10).reverse().forEach(s=>{const p=P.find(x=>+x.cod===+s.produs)||{},tr=document.createElement('tr');tr.innerHTML='<td></td><td class="r"></td><td></td>';const c=tr.children;c[0].textContent=p.denumire||s.produs;c[1].textContent=+(+s.kg).toFixed(2);c[2].textContent=String(s.cod_bara);l.tBodies[0].append(tr);});
    $('st').textContent=busy?'Se salvează…':pend.length?pend.length+' în așteptare':'Salvat ✓';}
  async function flush(){if(busy||!pend.length)return;busy=true;const b=pend.slice();draw();
    try{await saveMany('Scanari',b);SC.push(...b);pend=pend.filter(x=>!b.includes(x));store();}catch(e){$('st').textContent='Eroare salvare: '+e.message;}busy=false;draw();}
  function scan(v){v=v.trim();if(!v)return;const b=parse(v);if(!b)return msg('Cod invalid',0);
    if(v===lc&&Date.now()-lt<1500)return msg('Dublură ignorată (același cod scanat de două ori)',0);
    const p=P.find(x=>+x.cod===+b.product);if(!p)return msg('Produs necunoscut: '+b.product,0);
    const sz=String(p.tip)==='doner'?sizeOf(b.kg,S):'';if(sz===null)return msg('Greutate în afara dimensiunilor ('+b.kg+' kg)',0);
    lc=v;lt=Date.now();pend.push({id:uid(),data:$('d').value,tip:'intrare',client:'',cod_bara:b.code,produs:+b.product,kg:b.kg,utilizator:u.utilizator});store();
    msg('OK · '+p.denumire+' · '+b.kg+' kg'+(sz?' · dim. '+sz:''),1);draw();}
  const s=$('s');s.focus();s.onblur=()=>setTimeout(()=>{const a=document.activeElement;if(s.isConnected&&(!a||a===document.body))s.focus();},200);
  s.onkeydown=e=>{if(e.key==='Enter'){scan(s.value);s.value='';}};
  $('sv').onclick=flush;$('d').onchange=draw;
  $('un').onclick=async()=>{if(pend.length){pend.pop();store();draw();return;}
    const last=SC.filter(x=>x.tip==='intrare'&&nd(x.data)===$('d').value&&x.utilizator===u.utilizator).pop();if(!last)return;
    if(u.rol!=='admin'){alert('Doar administratorul poate șterge o scanare deja salvată.');return;}
    if(!confirm('Ștergeți ultima scanare salvată?'))return;try{await del('Scanari',last.id);SC.splice(SC.indexOf(last),1);draw();}catch(e){alert(e.message);}};
  const tm=setInterval(()=>{if(!el.isConnected){clearInterval(tm);return;}flush();},4000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&el.isConnected)flush();});
  draw();if(pend.length)flush();}
