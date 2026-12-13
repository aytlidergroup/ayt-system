import{list}from'../../js/api.js';
import{nd}from'../../js/utile.js';
import{iso,add,luniN,nSapt,isoWeek,zm}from'../../js/saptamani.js';
const SEMI='Semiprocesat',tp=p=>String(p.tip),kgOf=(l,p)=>tp(p)==='doner'?+l.cantitate*+l.dimensiune:tp(p)==='cutie'?+l.cantitate*(+p.kg_unitate||0):+l.cantitate;
const sum=a=>a.reduce((s,r)=>s+(+r.procent||0),0)||1;
export async function render(el){
  let P,PL,R,M,RS;try{[P,PL,R,M,RS]=(await Promise.all(['Produse','Plan','Retete','MateriiPrime','ReteteSemi'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Necesar materii</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Necesar materii</h2><div class="glass pnl"><div class="bar"><label>An<select id="y"></select></label><label class="gr">Săptămâna de producție<select id="w"></select></label><button class="btn s" id="pv">◀</button><button class="btn s" id="nx">▶</button><button class="btn" id="rl">↻</button></div><p class="mut" id="ex"></p></div><div id="rz" class="mt"></div>';
  const $=i=>el.querySelector('#'+i),now=isoWeek(add(iso(new Date()),7));let Y=now.y,W=now.n;
  function opts(){$('y').innerHTML=[now.y-1,now.y,now.y+1].map(y=>'<option>'+y+'</option>').join('');$('y').value=Y;let h='';for(let n=1;n<=nSapt(Y);n++){const m=luniN(Y,n);h+='<option value="'+n+'">S'+n+' · '+zm(m)+' – '+zm(add(m,6))+'</option>';}$('w').innerHTML=h;if(W>nSapt(Y))W=nSapt(Y);$('w').value=W;}
  function nav(d){let n=W+d,y=Y;if(n<1){y--;n=nSapt(y);}else if(n>nSapt(y)){y++;n=1;}Y=y;W=n;opts();draw();}
  const MP=c=>M.find(x=>+x.cod===+c)||{},PM=c=>P.find(x=>+x.cod===+c)||{};
  function draw(){const mon=luniN(Y,W),L=PL.filter(x=>nd(x.saptamana)===mon&&+x.cantitate>0),raw={},semi={},fr=new Set();let tk=0;
    $('ex').textContent='Se folosește „Necesar” introdus în Plan pentru săptămâna '+W+' ('+mon+' → '+add(mon,6)+').';
    L.forEach(l=>{const p=PM(l.produs),kg=kgOf(l,p),rc=R.filter(r=>+r.produs===+l.produs);tk+=kg;if(!rc.length){fr.add(l.produs+' '+(p.denumire||''));return;}
      const s=sum(rc);rc.forEach(r=>{const need=kg*(+r.procent||0)/s;if(String(MP(r.materie).categorie)===SEMI)semi[r.materie]=(semi[r.materie]||0)+need;else raw[r.materie]=(raw[r.materie]||0)+need;});});
    Object.entries(semi).forEach(([c,need])=>{const rs=RS.filter(r=>+r.semi===+c);if(!rs.length){fr.add('semiprocesat '+c+' '+(MP(c).denumire||''));return;}const s=sum(rs);rs.forEach(r=>{raw[r.materie]=(raw[r.materie]||0)+need*(+r.procent||0)/s;});});
    const out=$('rz');out.innerHTML='';
    if(!L.length){out.innerHTML='<div class="glass pnl"><span class="mut">Nu există „Necesar” introdus în Plan pentru această săptămână.</span></div>';return;}
    const g={};Object.entries(raw).forEach(([c,v])=>{const m=MP(c),k=String(m.categorie||'').trim()||'Fără categorie';(g[k]=g[k]||[]).push({c,n:m.denumire||'(necunoscută)',v,pr:+m.pret_kg||0});});
    let tot=0;const cats=Object.keys(g).sort((a,b)=>a==='Fără categorie'?1:b==='Fără categorie'?-1:a.localeCompare(b));
    const card=(title,sub,rows,cols)=>{const d=document.createElement('div');d.className='glass pnl mt';d.innerHTML='<div class="hd"><b></b><span class="mut"></span></div><div class="sc"><table class="tb"></table></div>';d.querySelector('b').textContent=title;d.querySelector('.mut').textContent=sub;
      const t=d.querySelector('table');t.innerHTML='<thead><tr><th>Cod</th><th>Denumire</th><th class="r">Necesar (kg)</th><th class="r">Preț / kg</th><th class="r">Cost (lei)</th></tr></thead><tbody></tbody>';
      rows.forEach(x=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td class="r"></td><td class="r"></td><td class="r"></td>';const c=tr.children;c[0].textContent=x.c;c[1].textContent=x.n;c[2].textContent=+x.v.toFixed(2);c[3].textContent=x.pr||'—';c[4].textContent=+(x.v*x.pr).toFixed(2);t.tBodies[0].append(tr);});return d;};
    const sm=document.createElement('div');sm.className='glass pnl';out.append(sm);
    if(Object.keys(semi).length){const rows=Object.entries(semi).map(([c,v])=>({c,n:MP(c).denumire||'',v,pr:+MP(c).pret_kg||0}));out.append(card('Semiprocesate de produs','kg · sunt incluse în materiile prime de mai jos',rows));}
    cats.forEach(k=>{const rows=g[k].sort((a,b)=>b.v-a.v),ct=rows.reduce((a,x)=>a+x.v*x.pr,0),kg=rows.reduce((a,x)=>a+x.v,0);tot+=ct;out.append(card(k,+kg.toFixed(1)+' kg · '+(+ct.toFixed(2))+' lei',rows));});
    sm.innerHTML='<b></b><p class="mut"></p>';sm.firstChild.textContent='Producție planificată: '+(+tk.toFixed(1))+' kg · Cost total materii prime: '+(+tot.toFixed(2))+' lei';
    sm.querySelector('p').textContent=fr.size?'Fără rețetă: '+[...fr].join(', ')+' (nu sunt incluse).':'';}
  $('y').onchange=()=>{Y=+$('y').value;if(W>nSapt(Y))W=nSapt(Y);opts();draw();};$('w').onchange=()=>{W=+$('w').value;draw();};$('pv').onclick=()=>nav(-1);$('nx').onclick=()=>nav(1);
  $('rl').onclick=async()=>{try{[PL,R,M,RS]=(await Promise.all(['Plan','Retete','MateriiPrime','ReteteSemi'].map(list))).map(x=>x.rows);draw();}catch(e){alert(e.message);}};
  opts();draw();}
