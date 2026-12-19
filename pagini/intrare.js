import{list,saveMany}from'../js/api.js';
import{parse,sizeOf}from'../js/cod_bare.js';
import{today,beep,uid}from'../js/utile.js';
import{scanner}from'../js/scanare.js';
export async function render(el,u){
  const[P,S]=(await Promise.all(['Produse','DimensiuniDoner'].map(list))).map(x=>x.rows);
  el.innerHTML='<h2>Intrare</h2><div class="glass pnl"><div id="sc"></div><div class="msg mt" id="m"></div><div class="bar mt"><b class="gr" id="ct"></b><button class="btn p" id="rg">Înregistrează</button></div></div><div class="glass pnl mt"><div class="sc"><table class="tb ed" id="t"></table></div></div>';
  const $=i=>el.querySelector('#'+i),K='lot:intrare:'+u.utilizator;let lot=[],lc='',lt=0,busy=false;
  try{lot=JSON.parse(localStorage.getItem(K)||'[]');}catch(e){}
  const store=()=>{try{localStorage.setItem(K,JSON.stringify(lot));}catch(e){}};
  const msg=(t,ok)=>{const m=$('m');m.className='msg mt '+(ok?'ok':'bad');m.textContent=t;beep(ok);};
  function draw(){const t=$('t');t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Produs</th><th>Dim.</th><th class="r" data-s>Kg</th><th class="n"></th></tr></thead><tbody></tbody>';
    $('ct').textContent=lot.length+' cutii · '+(+lot.reduce((a,x)=>a+x.kg,0).toFixed(2))+' kg';
    if(!lot.length)t.tBodies[0].innerHTML='<tr><td colspan="6" class="mut">Scanați cutiile. Lista rămâne până apăsați „Înregistrează”.</td></tr>';
    for(let i=lot.length-1;i>=0;i--){const x=lot[i],tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td></td><td></td><td class="r"></td><td class="n"><button class="x" title="Șterge">✕</button></td>';const c=tr.children;
      c[0].textContent=i+1;c[1].textContent=x.cod;c[2].textContent=x.n;c[3].textContent=x.sz?x.sz+' kg':'';c[4].textContent=x.kg;c[5].firstChild.onclick=()=>{lot.splice(i,1);store();draw();};t.tBodies[0].append(tr);}}
  function scan(v){v=v.trim();if(!v)return;const b=parse(v);if(!b)return msg('Cod invalid',0);
    if(v===lc&&Date.now()-lt<1500)return msg('Dublură ignorată (același cod scanat de două ori)',0);
    const p=P.find(x=>+x.cod===+b.product);if(!p)return msg('Produs necunoscut: '+b.product,0);
    const sz=String(p.tip)==='doner'?sizeOf(b.kg,S):'';if(sz===null)return msg('Greutate în afara dimensiunilor ('+b.kg+' kg)',0);
    lc=v;lt=Date.now();lot.push({code:b.code,prod:+b.product,cod:p.cod,n:p.denumire,sz,kg:b.kg});store();
    msg('OK · '+p.cod+' · '+p.denumire+' · '+b.kg+' kg',1);draw();}
  $('rg').onclick=async()=>{if(!lot.length||busy)return;busy=true;$('rg').disabled=true;const d=today();
    const rows=lot.map((x,i)=>({id:uid(i),data:d,tip:'intrare',client:'',cod_bara:x.code,produs:x.prod,kg:x.kg,utilizator:u.utilizator}));
    try{await saveMany('Scanari',rows);const n=lot.length;lot=[];store();draw();msg('Înregistrat: '+n+' cutii. Puteți începe un lot nou.',1);}catch(e){msg('Eroare la înregistrare: '+e.message,0);}
    busy=false;$('rg').disabled=false;};
  scanner($('sc'),scan);draw();}
