import{list,save,saveMany}from'../js/api.js';
import{parse,sizeOf}from'../js/cod_bare.js';
import{nd,today,beep,uid}from'../js/utile.js';
export async function render(el,u){
  const[P,C,D,S,O,SC,PC]=(await Promise.all(['Produse','Clienti','Soferi','DimensiuniDoner','Comenzi','Scanari','ProduseClient'].map(list))).map(x=>x.rows);
  el.innerHTML='<h2>Ieșire</h2><div class="card glass"><label>Data<input type="date" id="d"></label><label>Șofer<select id="dr"><option value="">— alegeți —</option></select></label></div><div class="cards mt" id="cu"></div><div id="w"></div>';
  const $=i=>el.querySelector('#'+i);let cust='',scans=[];
  $('d').value=today();D.forEach(x=>$('dr').append(new Option(x.nume,x.nume)));
  const done=n=>SC.some(s=>s.tip==='iesire'&&s.client===n&&nd(s.data)===$('d').value);
  function custs(){cust='';scans=[];$('w').innerHTML='';$('cu').innerHTML='';
    C.filter(x=>$('dr').value&&x.sofer===$('dr').value).forEach(x=>{const b=document.createElement('button');b.className='btn big'+(done(x.denumire)?' g':'');b.textContent=(done(x.denumire)?'✓ ':'')+x.denumire;b.onclick=()=>pick(x.denumire);$('cu').append(b);});}
  const lines=()=>O.filter(o=>nd(o.data)===$('d').value&&o.client===cust&&+o.cantitate>0).map(o=>{const p=P.find(x=>+x.cod===+o.produs)||{},dn=String(o.unitate).startsWith('doner'),sz=dn?String(o.unitate).split(' ')[1]:'';
    return{prod:+o.produs,sz,name:p.denumire||o.produs,need:+o.cantitate,kg:o.unitate==='kg',lbl:dn?'buc · '+sz+' kg':o.unitate};});
  const got=l=>scans.filter(s=>s.prod===l.prod&&s.sz===l.sz).reduce((a,s)=>a+(l.kg?s.kg:1),0);
  function pick(n){cust=n;scans=[];$('cu').innerHTML='';
    $('w').innerHTML='<div class="card glass"><h3 style="margin:0"></h3><input id="s" placeholder="Scanați codul…" inputmode="none" autocomplete="off"><div class="msg" id="m"></div><div id="ls"></div><details id="ad"><summary class="btn">+ Adaugă produs în comandă</summary><div class="card glass mt"><label>Produs<select id="ap"></select></label><label id="aszl">Dimensiune (kg)<select id="asz"></select></label><label>Cantitate<input id="aq" type="number" inputmode="decimal" min="0" step="any"></label><button class="btn p" id="aadd">Adaugă</button></div></details><div class="row mt"><button class="btn" id="bk">Înapoi</button><button class="btn p" id="fin">Finalizează</button></div></div>';
    $('w').querySelector('h3').textContent=n;draw();const s=$('s');s.focus();s.onblur=()=>setTimeout(()=>{const a=document.activeElement;if(s.isConnected&&(!a||a===document.body))s.focus();},200);
    s.onkeydown=e=>{if(e.key==='Enter'){scan(s.value);s.value='';}};
    const ap=$('ap'),pr=()=>P.find(x=>+x.cod===+ap.value)||{};
    ap.innerHTML=P.filter(x=>PC.some(c=>c.client===cust&&+c.produs===+x.cod)).map(x=>`<option value="${x.cod}">${x.denumire}</option>`).join('');$('asz').innerHTML=S.map(x=>`<option>${x.dimensiune}</option>`).join('');
    const sync=()=>{$('aszl').style.display=String(pr().tip)==='doner'?'':'none';};ap.onchange=sync;sync();
    $('aadd').onclick=async()=>{const q=+$('aq').value;if(!ap.value)return msg('Clientul nu are produse atribuite',0);if(!(q>0))return msg('Introduceți cantitatea',0);
      const t=String(pr().tip),o={id:uid(),data:$('d').value,client:cust,sofer:$('dr').value,produs:ap.value,cantitate:q,unitate:t==='doner'?'doner '+$('asz').value:t==='kg'?'kg':'cutii'};
      try{await save('Comenzi',o);O.push(o);$('aq').value='';$('ad').open=false;draw();s.focus();msg('Produs adăugat: '+pr().denumire,1);}catch(e){msg(e.message,0);}};
    $('bk').onclick=()=>{s.onblur=null;custs();};$('fin').onclick=finish;}
  function msg(t,ok){const m=$('m');m.className='msg '+(ok?'ok':'bad');m.textContent=t;beep(ok);}
  function draw(){const L=lines();$('ls').innerHTML=L.length?'':'<p class="err">Clientul nu are produse în comandă. Adăugați produse mai jos.</p>';
    if(!L.length&&$('ad'))$('ad').open=true;
    L.forEach(l=>{const g=got(l),r=document.createElement('div');r.className='ln'+(g>=l.need?' done':'');
      r.innerHTML='<div><span></span><small></small></div><b></b>';r.querySelector('span').textContent=l.name;r.querySelector('small').textContent=l.lbl;
      r.querySelector('b').textContent=(g>=l.need?'✓ ':'')+(+g.toFixed(2))+' / '+l.need;$('ls').append(r);});}
  function scan(v){v=v.trim();if(!v)return;const b=parse(v);if(!b)return msg('Cod invalid',0);
    const p=P.find(x=>+x.cod===+b.product);if(!p)return msg('Produs necunoscut: '+b.product,0);
    if(PC.some(c=>c.client===cust)&&!PC.some(c=>c.client===cust&&+c.produs===+b.product))return msg('Produsul NU aparține clientului: '+p.denumire,0);
    const sz=String(p.tip)==='doner'?sizeOf(b.kg,S):'';if(sz===null)return msg('Greutate în afara dimensiunilor ('+b.kg+' kg)',0);
    const l=lines().find(x=>x.prod===+b.product&&x.sz===String(sz));
    if(!l)return msg('NU este în comandă: '+p.denumire+(sz?' '+sz+' kg':''),0);
    if(got(l)>=l.need)return msg('Cantitate depășită: '+p.denumire,0);
    scans.push({prod:l.prod,sz:l.sz,kg:b.kg,code:b.code});msg('OK · '+p.denumire+' · '+b.kg+' kg',1);draw();}
  async function finish(){if(!scans.length)return;
    if(lines().some(l=>got(l)<l.need)&&!confirm('Comanda nu este completă. Salvați oricum?'))return;
    const rows=scans.map((s,i)=>({id:uid(i),data:$('d').value,tip:'iesire',client:cust,cod_bara:s.code,produs:s.prod,kg:s.kg,utilizator:u.utilizator}));
    $('fin').disabled=true;try{await saveMany('Scanari',rows);SC.push(...rows);$('s').onblur=null;custs();}catch(e){$('fin').disabled=false;msg(e.message,0);}}
  $('dr').onchange=custs;$('d').onchange=custs;}
