import{list,save,del}from'../../js/api.js';
import{sizeOf}from'../../js/cod_bare.js';
import{nd}from'../../js/utile.js';
import{gaseste}from'../../js/cautare.js';
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const add=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d);};
const luni=s=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d);};
const luni1=y=>luni(y+'-01-04');
const luniN=(y,n)=>add(luni1(y),7*(n-1));
const nSapt=y=>new Date(add(luniN(y,53),3)+'T12:00:00').getFullYear()===y?53:52;
const isoWeek=s=>{const m=luni(s),y=new Date(add(m,3)+'T12:00:00').getFullYear();return{y,n:Math.round((new Date(m+'T12:00:00')-new Date(luni1(y)+'T12:00:00'))/864e5/7)+1};};
const zm=s=>s.slice(8,10)+'.'+s.slice(5,7);
export async function render(el,u){
  let P,S,R,M,PL,SC;
  try{[P,S,R,M,PL,SC]=(await Promise.all(['Produse','DimensiuniDoner','Retete','MateriiPrime','Plan','Scanari'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Plan de producție</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message;return;}
  el.innerHTML='<h2>Plan de producție</h2><div class="glass pnl"><div class="bar"><label>An<select id="y"></select></label><label class="gr">Săptămâna<select id="w"></select></label><button class="btn s" id="pv">◀</button><button class="btn s" id="nx">▶</button><button class="btn" id="rl">↻</button></div><div class="bar mt"><label class="gr">Căutare<input id="f" placeholder="cod sau nume…"></label><label class="chk"><span>Doar cu mișcări</span><input type="checkbox" id="mv"></label><span class="mut" id="n"></span></div><p class="mut" id="ex"></p></div><div class="glass pnl mt"><div class="sc"><table class="tb ed pl" id="t"></table></div></div><div class="glass pnl mt"><b>Materii prime pentru necesarul introdus</b><div class="sc mt"><table class="tb" id="m"></table></div><p class="mut" id="w2"></p></div>';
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
        try{if(q>0){const row=ex?Object.assign(ex,{cantitate:q}):{id,saptamana:nxt,produs:+r.p.cod,dimensiune:r.z,cantitate:q};await save('Plan',row);if(!ex)PL.push(row);}else if(ex){await del('Plan',id);PL.splice(PL.indexOf(ex),1);}tot();mat(nxt);}catch(e){alert(e.message);}};
      t.tBodies[0].append(tr);});
    const tr=document.createElement('tr');tr.innerHTML='<td></td><td><b>TOTAL</b></td><td></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td>';tr.className='tot';t.tBodies[0].append(tr);
    const S2=f=>+L.reduce((a,r)=>a+f(r),0).toFixed(1);tot=()=>{const q=[r=>r.st,r=>r.v,r=>r.pd,r=>r.need,r=>r.avg,r=>r.w1,r=>r.w2,r=>r.w3,r=>r.w4];q.forEach((f,i)=>{tr.children[3+i].innerHTML='<b>'+S2(f)+'</b>';});};tot();mat(nxt);}
  let tot=()=>{};
  function mat(nxt){const m={},fr=new Set();PL.filter(x=>nd(x.saptamana)===nxt&&+x.cantitate>0).forEach(l=>{const kg=+l.cantitate*+l.dimensiune,rc=R.filter(r=>+r.produs===+l.produs);
      if(!rc.length){fr.add(l.produs);return;}const sm=rc.reduce((a,r)=>a+(+r.procent||0),0)||1;rc.forEach(r=>{m[+r.materie]=(m[+r.materie]||0)+kg*(+r.procent||0)/sm;});});
    const t=$('m');t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Materie primă</th><th class="r">Necesar (kg)</th><th class="r">Cost (lei)</th></tr></thead><tbody></tbody>';
    const E=Object.entries(m).sort((a,b)=>b[1]-a[1]);let ct=0;if(!E.length)t.tBodies[0].innerHTML='<tr><td colspan="5" class="mut">Introduceți necesarul pentru produse care au rețetă.</td></tr>';
    E.forEach(([k,v],i)=>{const mp=M.find(x=>+x.cod===+k)||{},cost=v*(+mp.pret_kg||0),tr=document.createElement('tr');ct+=cost;tr.innerHTML='<td class="n"></td><td></td><td></td><td class="r"></td><td class="r"></td>';const c=tr.children;
      c[0].textContent=i+1;c[1].textContent=k;c[2].textContent=mp.denumire||'(necunoscută)';c[3].textContent=+v.toFixed(1);c[4].textContent=+cost.toFixed(2);t.tBodies[0].append(tr);});
    if(E.length){const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td><b>TOTAL</b></td><td></td><td class="r"><b></b></td>';tr.children[4].firstChild.textContent=+ct.toFixed(2);t.tBodies[0].append(tr);}
    $('w2').textContent=fr.size?'Fără rețetă: '+[...fr].join(', ')+'.':'';}
  $('y').onchange=()=>{Y=+$('y').value;if(W>nSapt(Y))W=nSapt(Y);opts();draw();};$('w').onchange=()=>{W=+$('w').value;draw();};
  $('pv').onclick=()=>nav(-1);$('nx').onclick=()=>nav(1);$('f').oninput=draw;$('mv').onchange=draw;
  $('rl').onclick=async()=>{try{[SC,PL]=(await Promise.all(['Scanari','Plan'].map(list))).map(x=>x.rows);build();draw();}catch(e){alert(e.message);}};
  const tm=setInterval(async()=>{if(!el.isConnected){clearInterval(tm);return;}const a=document.activeElement;if(a&&a.closest&&a.closest('#t'))return;
    try{[SC,PL]=(await Promise.all(['Scanari','Plan'].map(list))).map(x=>x.rows);build();draw();}catch(e){}},60000);
  build();opts();draw();}
