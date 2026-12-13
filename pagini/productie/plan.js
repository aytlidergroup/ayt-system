import{list,save,del}from'../../js/api.js';
import{sizeOf}from'../../js/cod_bare.js';
import{nd}from'../../js/utile.js';
import{gaseste}from'../../js/cautare.js';
import{iso,add,luni,luniN,nSapt,isoWeek,zm}from'../../js/saptamani.js';
export async function render(el,u){
  let P,S,PL,SC;
  try{[P,S,PL,SC]=(await Promise.all(['Produse','DimensiuniDoner','Plan','Scanari'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Plan de producție</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message;return;}
  el.innerHTML='<h2>Plan de producție</h2><div class="glass pnl"><div class="bar"><label>An<select id="y"></select></label><label class="gr">Săptămâna<select id="w"></select></label><button class="btn s" id="pv">◀</button><button class="btn s" id="nx">▶</button><button class="btn" id="rl">↻</button></div><div class="bar mt"><label class="gr">Căutare<input id="f" placeholder="cod sau nume…"></label><label class="chk"><span>Doar cu mișcări</span><input type="checkbox" id="mv"></label><span class="mut" id="n"></span></div><p class="mut" id="ex"></p></div><div class="glass pnl mt"><div class="sc"><table class="tb ed pl" id="t"></table></div></div>';
  const $=i=>el.querySelector('#'+i),now=isoWeek(iso(new Date()));let Y=now.y,W=now.n,st={},sv={},pr={};
  const dons=()=>P.filter(p=>String(p.tip)==='doner').sort((a,b)=>+a.cod-+b.cod),sizes=()=>S.map(s=>String(s.dimensiune)).sort((a,b)=>+a-+b);
  function build(){st={};sv={};pr={};const PM={};P.forEach(p=>PM[+p.cod]=p);
    SC.forEach(s=>{const t=s.tip;if(t!=='intrare'&&t!=='iesire')return;const p=PM[+s.produs];if(!p||String(p.tip)!=='doner')return;const z=sizeOf(+s.kg,S);if(z===null)return;
      const k=(+p.cod)+'|'+z;st[k]=(st[k]||0)+(t==='intrare'?1:-1);const d=nd(s.data);if(!/^\d{4}-\d\d-\d\d$/.test(d))return;
      const w=luni(d),m=t==='iesire'?sv:pr;(m[k]=m[k]||{})[w]=((m[k]||{})[w]||0)+1;});}
  function opts(){$('y').innerHTML=[now.y-1,now.y,now.y+1].map(y=>'<option>'+y+'</option>').join('');$('y').value=Y;
    let h='';for(let n=1;n<=nSapt(Y);n++){const m=luniN(Y,n);h+='<option value="'+n+'">S'+n+' · '+zm(m)+' – '+zm(add(m,6))+'</option>';}$('w').innerHTML=h;if(W>nSapt(Y))W=nSapt(Y);$('w').value=W;}
  function nav(d){let n=W+d,y=Y;if(n<1){y--;n=nSapt(y);}else if(n>nSapt(y)){y++;n=1;}Y=y;W=n;opts();draw();}
  let upd=()=>{};
  function draw(){const mon=luniN(Y,W),nxt=add(mon,7),wn=n=>isoWeek(add(mon,7*n)).n,H=['Cod','Produs','Dim.','Stoc live','Vândut S'+W,'Produs S'+W,'Necesar S'+wn(1),'Medie 4 săpt.','S'+wn(-1),'S'+wn(-2),'S'+wn(-3),'S'+wn(-4)];
    $('ex').textContent='Săptămâna '+W+': '+mon+' → '+add(mon,6)+'. Stoc live = intrări − ieșiri (se actualizează automat la 60 s). „Necesar” se salvează pentru săptămâna '+wn(1)+'. Unități: bucăți.';
    const rows=[];dons().forEach(p=>sizes().forEach(z=>{const k=(+p.cod)+'|'+z,w=i=>(sv[k]||{})[add(mon,-7*i)]||0,pl=PL.find(x=>String(x.id)===nxt+'|'+(+p.cod)+'|'+z),r={p,z,k,st:st[k]||0,v:(sv[k]||{})[mon]||0,pd:(pr[k]||{})[mon]||0,need:pl?+pl.cantitate:0,w1:w(1),w2:w(2),w3:w(3),w4:w(4)};r.avg=(r.w1+r.w2+r.w3+r.w4)/4;rows.push(r);}));
    const L=gaseste(rows.filter(r=>!$('mv').checked||r.st||r.v||r.pd||r.need||r.w1||r.w2||r.w3||r.w4),$('f').value,r=>r.p.cod+' '+r.p.denumire);
    $('n').textContent=L.length+' rânduri';const t=$('t');t.innerHTML='<thead><tr>'+H.map((h,i)=>'<th class="'+(i>2?'r':'')+'">'+h+'</th>').join('')+'</tr></thead><tbody></tbody>';
    if(!L.length)t.tBodies[0].innerHTML='<tr><td colspan="12" class="mut">Niciun rând.</td></tr>';
    L.forEach(r=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td></td><td class="r"><b></b></td><td class="r"></td><td class="r"></td><td class="r"><input type="number" min="0" step="1"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td>';const c=tr.children;
      c[0].textContent=r.p.cod;c[1].textContent=r.p.denumire;c[2].textContent=r.z+' kg';c[3].firstChild.textContent=r.st;if(r.st<0)c[3].className='r err';c[4].textContent=r.v;c[5].textContent=r.pd;
      const inp=c[6].firstChild;inp.value=r.need||'';c[7].textContent=+r.avg.toFixed(1);c[8].textContent=r.w1;c[9].textContent=r.w2;c[10].textContent=r.w3;c[11].textContent=r.w4;
      inp.onchange=async()=>{const q=Math.max(0,Math.round(+inp.value||0)),id=nxt+'|'+(+r.p.cod)+'|'+r.z,ex=PL.find(x=>String(x.id)===id);inp.value=q||'';r.need=q;
        try{if(q>0){const row=ex?Object.assign(ex,{cantitate:q}):{id,saptamana:nxt,produs:+r.p.cod,dimensiune:r.z,cantitate:q};await save('Plan',row);if(!ex)PL.push(row);}else if(ex){await del('Plan',id);PL.splice(PL.indexOf(ex),1);}tot();}catch(e){alert(e.message);}};
      t.tBodies[0].append(tr);});
    const tr=document.createElement('tr');tr.innerHTML='<td></td><td><b>TOTAL</b></td><td></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td>';tr.className='tot';t.tBodies[0].append(tr);
    const S2=f=>+L.reduce((a,r)=>a+f(r),0).toFixed(1);tot=()=>{const q=[r=>r.st,r=>r.v,r=>r.pd,r=>r.need,r=>r.avg,r=>r.w1,r=>r.w2,r=>r.w3,r=>r.w4];q.forEach((f,i)=>{tr.children[3+i].innerHTML='<b>'+S2(f)+'</b>';});};tot();}
  let tot=()=>{};
  $('y').onchange=()=>{Y=+$('y').value;if(W>nSapt(Y))W=nSapt(Y);opts();draw();};$('w').onchange=()=>{W=+$('w').value;draw();};
  $('pv').onclick=()=>nav(-1);$('nx').onclick=()=>nav(1);$('f').oninput=draw;$('mv').onchange=draw;
  $('rl').onclick=async()=>{try{[SC,PL]=(await Promise.all(['Scanari','Plan'].map(list))).map(x=>x.rows);build();draw();}catch(e){alert(e.message);}};
  const tm=setInterval(async()=>{if(!el.isConnected){clearInterval(tm);return;}const a=document.activeElement;if(a&&a.closest&&a.closest('#t'))return;
    try{[SC,PL]=(await Promise.all(['Scanari','Plan'].map(list))).map(x=>x.rows);build();draw();}catch(e){}},60000);
  build();opts();draw();}
