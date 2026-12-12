import{list,save,saveMany}from'../js/api.js';
import{parse,sizeOf}from'../js/cod_bare.js';
import{nd,today,beep,uid}from'../js/utile.js';
import{combo,gaseste}from'../js/cautare.js';
export async function render(el,u){
  const[P,C,D,S,O,SC,PC]=(await Promise.all(['Produse','Clienti','Soferi','DimensiuniDoner','Comenzi','Scanari','ProduseClient'].map(list))).map(x=>x.rows);
  el.innerHTML='<h2>Ieșire</h2><div class="glass pnl"><div class="bar"><label>Data<input type="date" id="d"></label><label class="gr">Șofer<div id="cd"></div></label></div></div><div id="w"></div>';
  const $=i=>el.querySelector('#'+i);let dr='',cust='',scans=[];$('d').value=today();
  combo($('cd'),{items:D,text:x=>x.nume,placeholder:'Căutați șoferul…',onPick:x=>{dr=x?x.nume:'';custs();}});
  const ofDay=()=>O.filter(o=>nd(o.data)===$('d').value&&o.sofer===dr&&+o.cantitate>0);
  const done=n=>SC.some(s=>s.tip==='iesire'&&s.client===n&&nd(s.data)===$('d').value);
  function custs(){cust='';scans=[];const w=$('w');
    if(!dr){w.innerHTML='<p class="mut pnl">Alegeți șoferul pentru a vedea comenzile lui.</p>';return;}
    const all=ofDay(),names=[...new Set(all.map(o=>o.client))];
    w.innerHTML='<div class="glass pnl mt"><div class="bar"><label class="gr">Căutare client<input id="f" placeholder="Scrieți orice parte din nume…"></label><span class="mut" id="n"></span></div><div class="sc mt"><table class="tb" id="t"></table></div></div>';
    const draw=()=>{const L=gaseste(names,$('f').value);$('n').textContent=L.length+' / '+names.length+' clienți';const t=$('t');
      t.innerHTML='<thead><tr><th>Client</th><th class="r">Linii</th><th>Stare</th></tr></thead><tbody></tbody>';
      if(!names.length){t.tBodies[0].innerHTML='<tr><td colspan="3" class="mut">Nu există comenzi pentru acest șofer la data aleasă.</td></tr>';return;}
      L.forEach(n=>{const tr=document.createElement('tr');tr.className='clk';tr.innerHTML='<td></td><td class="r"></td><td></td>';const c=tr.children;
        c[0].textContent=n;c[1].textContent=all.filter(o=>o.client===n).length;c[2].innerHTML=done(n)?'<span class="tag ok">Ieșit</span>':'<span class="tag">În așteptare</span>';tr.onclick=()=>pick(n);t.tBodies[0].append(tr);});};
    $('f').oninput=draw;draw();}
  const lines=()=>ofDay().filter(o=>o.client===cust).map(o=>{const p=P.find(x=>+x.cod===+o.produs)||{},dn=String(o.unitate).startsWith('doner'),sz=dn?String(o.unitate).split(' ')[1]:'';
    return{prod:+o.produs,sz,name:p.denumire||o.produs,need:+o.cantitate,kg:o.unitate==='kg'};});
  const got=l=>scans.filter(s=>s.prod===l.prod&&s.sz===l.sz).reduce((a,s)=>a+(l.kg?s.kg:1),0);
  function msg(t,ok){const m=$('m');m.className='msg mt '+(ok?'ok':'bad');m.textContent=t;beep(ok);}
  function pick(n){cust=n;scans=[];
    $('w').innerHTML='<div class="glass pnl mt"><div class="bar"><b class="gr" id="cn"></b><button class="btn s" id="bk">← Înapoi</button></div><input id="s" class="mt" placeholder="Scanați codul…" inputmode="none" autocomplete="off"><div class="msg mt" id="m"></div><div class="sc mt"><table class="tb" id="t"></table></div><details id="ad" class="mt"><summary class="btn">+ Adaugă produs în comandă</summary><div class="bar mt"><label class="gr">Produs<div id="cp"></div></label><label id="aszl">Dim. (kg)<select id="asz"></select></label><label>Cantitate<input id="aq" type="number" inputmode="decimal" min="0" step="any" style="width:110px"></label><button class="btn p" id="aadd">Adaugă</button></div></details><button class="btn p mt" style="width:100%" id="fin">Finalizează</button></div>';
    $('cn').textContent=n;const s=$('s');s.focus();
    s.onblur=()=>setTimeout(()=>{const a=document.activeElement;if(s.isConnected&&(!a||a===document.body))s.focus();},200);
    s.onkeydown=e=>{if(e.key==='Enter'){scan(s.value);s.value='';}};
    let ap=null;const sync=()=>{$('aszl').style.display=ap&&String(ap.tip)==='doner'?'':'none';};
    $('asz').innerHTML=S.map(x=>`<option>${x.dimensiune}</option>`).join('');
    combo($('cp'),{items:P.filter(x=>PC.some(c=>c.client===cust&&+c.produs===+x.cod)),text:x=>x.denumire,placeholder:'Căutați produsul…',onPick:x=>{ap=x;sync();}});sync();
    $('aadd').onclick=async()=>{const q=+$('aq').value;if(!ap)return msg('Alegeți produsul (doar produsele clientului)',0);if(!(q>0))return msg('Introduceți cantitatea',0);
      const t=String(ap.tip),o={id:uid(),data:$('d').value,client:cust,sofer:dr,produs:ap.cod,cantitate:q,unitate:t==='doner'?'doner '+$('asz').value:t==='kg'?'kg':'cutii'};
      try{await save('Comenzi',o);O.push(o);$('aq').value='';$('ad').open=false;draw();s.focus();msg('Produs adăugat: '+ap.denumire,1);}catch(e){msg(e.message,0);}};
    $('bk').onclick=()=>{s.onblur=null;custs();};$('fin').onclick=finish;draw();}
  function draw(){const L=lines(),t=$('t');t.innerHTML='<thead><tr><th>Produs</th><th>Dim.</th><th class="r">Comandat</th><th class="r">Scanat</th><th></th></tr></thead><tbody></tbody>';
    if(!L.length){t.tBodies[0].innerHTML='<tr><td colspan="5" class="err">Clientul nu are produse în comandă. Adăugați mai jos.</td></tr>';$('ad').open=true;}
    L.forEach(l=>{const g=got(l),tr=document.createElement('tr');if(g>=l.need)tr.className='dn';tr.innerHTML='<td></td><td></td><td class="r"></td><td class="r"></td><td></td>';const c=tr.children;
      c[0].textContent=l.name;c[1].textContent=l.sz?l.sz+' kg':'';c[2].textContent=l.need+(l.kg?' kg':'');c[3].textContent=+g.toFixed(2);c[4].textContent=g>=l.need?'✓':'';t.tBodies[0].append(tr);});}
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
  $('d').onchange=custs;custs();}
