import{list}from'../../js/api.js';
import{nd}from'../../js/utile.js';
import{nrm}from'../../js/cautare.js';
import{iso,add,luniN,nSapt,isoWeek,zm}from'../../js/saptamani.js';
import{mutabil}from'../../js/mutare.js';
const SEMI='Semiprocesat',tp=p=>String(p.tip),sum=a=>a.reduce((s,r)=>s+(+r.procent||0),0)||1;
const kgOf=(l,p)=>tp(p)==='doner'?+l.cantitate*+l.dimensiune:tp(p)==='cutie'?+l.cantitate*(+p.kg_unitate||0):+l.cantitate;
const isMeat=m=>nrm(m.categorie).includes('carne'),f1=v=>+v.toFixed(1);
export async function render(el){
  let P,PL,R,M,RS;try{[P,PL,R,M,RS]=(await Promise.all(['Produse','Plan','Retete','MateriiPrime','ReteteSemi'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Necesar materii</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Necesar materii (șaorma)</h2><div class="glass pnl"><div class="bar"><label>An<select id="y"></select></label><label class="gr">Săptămâna de producție<select id="w"></select></label><button class="btn s" id="pv">◀</button><button class="btn s" id="nx">▶</button><button class="btn" id="rl">↻</button><label class="chk"><span>Ascunde fără necesar</span><input type="checkbox" id="hz"></label></div><p class="mut" id="ex"></p><div id="sm"></div></div><div class="tri mt"><div id="c1"></div><div id="c2"></div><div id="c3"></div></div>';
  const $=i=>el.querySelector('#'+i),now=isoWeek(add(iso(new Date()),7));let Y=now.y,W=now.n;
  const MP=c=>M.find(x=>+x.cod===+c)||{},PM=c=>P.find(x=>+x.cod===+c)||{};
  function opts(){$('y').innerHTML=[now.y-1,now.y,now.y+1].map(y=>'<option>'+y+'</option>').join('');$('y').value=Y;let h='';for(let n=1;n<=nSapt(Y);n++){const m=luniN(Y,n);h+='<option value="'+n+'">S'+n+' · '+zm(m)+' – '+zm(add(m,6))+'</option>';}$('w').innerHTML=h;if(W>nSapt(Y))W=nSapt(Y);$('w').value=W;}
  function nav(d){let n=W+d,y=Y;if(n<1){y--;n=nSapt(y);}else if(n>nSapt(y)){y++;n=1;}Y=y;W=n;opts();draw();}
  const card=(mid,title,sub)=>{const d=document.createElement('div');d.className='glass pnl mb';d.dataset.mid=mid;d.innerHTML='<div class="hd"><b></b><span class="mut"></span></div><div class="sc"><table class="tb"></table></div>';d.querySelector('b').textContent=title;d.querySelector('.mut').textContent=sub||'';return d;};
  const row=(t,cells,cls)=>{const tr=document.createElement('tr');if(cls)tr.className=cls;tr.innerHTML=cells.map((c,i)=>'<td'+(i>1?' class="r"':'')+'></td>').join('');cells.forEach((c,i)=>tr.children[i].textContent=c);t.tBodies[0].append(tr);};
  const tbl=(d,head)=>{const t=d.querySelector('table');t.innerHTML='<thead><tr>'+head.map((h,i)=>'<th class="'+(i>1?'r':'')+'">'+h+'</th>').join('')+'</tr></thead><tbody></tbody>';return t;};
  function draw(){const mon=luniN(Y,W),kgP={};
    PL.filter(x=>nd(x.saptamana)===mon&&+x.cantitate>0).forEach(l=>{const p=PM(l.produs);if(tp(p)==='doner')kgP[+l.produs]=(kgP[+l.produs]||0)+kgOf(l,p);});
    const tops={},nest={},tot={},nets={},bt={},meat={},mm={},ing={},fr=new Set(),left=[],aI=(c,v)=>{ing[c]=(ing[c]||0)+v;};
    // descompunere pe mai multe niveluri; întoarce carnea netă din q kg de c. „mix” = suntem în interiorul unui produs cu șarjă (mixer)
    const go=(c,q,d,mix)=>{const m=MP(c),sj=+m.sarja>0;
      if(String(m.categorie)!==SEMI){if(isMeat(m)){meat[c]=(meat[c]||0)+q;if(mix)mm[c]=(mm[c]||0)+q;if(d===0)tops[c]=(tops[c]||0)+q;return q;}aI(c,q);return 0;}
      if(d>8)return 0;const rs=RS.filter(r=>+r.semi===+c);if(!rs.length){fr.add('semiprocesat '+c+' '+(m.denumire||''));return 0;}
      const mx=mix||sj,s=sum(rs);let net=0;rs.forEach(r=>{net+=go(r.materie,q*(+r.procent||0)/s,d+1,mx);});
      if(d===0)tops[c]=(tops[c]||0)+q;else nest[c]=(nest[c]||0)+q;tot[c]=(tot[c]||0)+q;nets[c]=(nets[c]||0)+net;if(sj)bt[c]=(bt[c]||0)+q;return net;};
    P.filter(p=>tp(p)==='doner').sort((a,b)=>+a.cod-+b.cod).forEach(p=>{const rc=R.filter(r=>+r.produs===+p.cod),kg=kgP[+p.cod]||0;
      if(!rc.length){if(kg>0)fr.add(p.cod+' '+p.denumire);return;}
      const s=sum(rc),comp=rc.map(r=>({c:r.materie,v:kg*(+r.procent||0)/s}));left.push({p,kg,comp});comp.forEach(({c,v})=>{if(v)go(c,v,0,false);});});
    const ratio=c=>tot[c]?nets[c]/tot[c]:0,isSemi=c=>String(MP(c).categorie)===SEMI,sarja=c=>+MP(c).sarja||0;
    // coloana J: pentru produsele cu șarjă = nr. de șarje (total / mărime șarjă); pentru restul = carne netă din rețetă
    const jtxt=(c,v)=>!isSemi(c)?'':sarja(c)?f1(v/sarja(c))+' șarje':f1(v*ratio(c)),jnum=(c,v)=>isSemi(c)&&!sarja(c)?v*ratio(c):0;
    const tk=Object.values(kgP).reduce((a,b)=>a+b,0);let cost=0;[ing,meat].forEach(o=>Object.entries(o).forEach(([c,v])=>cost+=v*(+MP(c).pret_kg||0)));
    $('ex').textContent='Săptămâna '+W+' ('+mon+' → '+add(mon,6)+'): se folosește „Necesar” din Plan, descompus invers: șaorma → componente → (semiprocesate intermediare) → materii prime. Procentele vin din rețetele din Rețete și Semiprocesate.';
    $('sm').innerHTML='<b></b><p class="mut"></p>';$('sm').firstChild.textContent='Producție planificată: '+f1(tk)+' kg · Cost materii prime: '+(+cost.toFixed(2))+' lei';
    $('sm').querySelector('p').textContent=fr.size?'Fără rețetă (neincluse): '+[...fr].join(', ')+'.':'';
    // STÂNGA
    const c1=$('c1'),c2=$('c2'),c3=$('c3');[c1,c2,c3].forEach(c=>c.innerHTML='');
    left.filter(x=>!$('hz').checked||x.kg>0).forEach(({p,kg,comp})=>{const d=card('p'+p.cod,'','');d.querySelector('.hd').remove();const t=d.querySelector('table');t.className='tb bk';t.innerHTML='<thead><tr><th colspan="2"></th></tr></thead><tbody></tbody>';
      t.querySelector('th').textContent=p.cod+' · '+p.denumire+' — '+f1(kg)+' kg';comp.forEach(x=>row(t,[MP(x.c).denumire||x.c,f1(x.v)]));c1.append(d);});
    if(!left.length)c1.innerHTML='<div class="glass pnl mb"><span class="mut">Nicio șaorma cu rețetă. Creați rețetele în pagina Rețete.</span></div>';
    // MIJLOC
    const d2=card('mid','Componente (semiprocesate / carne)','total săptămână');const t2=tbl(d2,['Cod','Denumire','Total kg','Carne netă / șarje']);let a2=0,j2=0;
    Object.entries(tops).sort((a,b)=>+a[0]-+b[0]).forEach(([c,v])=>{a2+=v;j2+=jnum(c,v);row(t2,[c,MP(c).denumire||c,f1(v),jtxt(c,v)]);});row(t2,['','TOTAL',f1(a2),f1(j2)+' (carne netă)'],'tt');c2.append(d2);
    if(Object.keys(nest).length){const d4=card('nest','Semiprocesate intermediare','folosite în interiorul altor semiprocesate');const t4=tbl(d4,['Cod','Denumire','Total kg','Carne netă / șarje']);
      Object.entries(nest).sort((a,b)=>+a[0]-+b[0]).forEach(([c,v])=>row(t4,[c,MP(c).denumire||c,f1(v),jtxt(c,v)]));c2.append(d4);}
    // ȘARJE (mixer): carne tocată clasic / economic
    if(Object.keys(bt).length){const d5=card('sarje','Șarje mixer','total ÷ mărime șarjă');const t5=tbl(d5,['Cod','Denumire','Total kg','Șarjă kg','Nr. șarje']);
      Object.entries(bt).sort((a,b)=>+a[0]-+b[0]).forEach(([c,v])=>row(t5,[c,MP(c).denumire||c,f1(v),sarja(c),f1(v/sarja(c))]));c2.append(d5);
      const d3=card('carnesarje','Carne pentru șarje (mixer)','din rețetele produselor cu șarjă');const t3=tbl(d3,['Cod','Denumire','kg']);let a3=0;const gm={};
      Object.entries(mm).forEach(([c,v])=>{const k=String(MP(c).categorie||'').trim()||'Fără categorie';(gm[k]=gm[k]||[]).push([c,v]);});
      Object.keys(gm).sort().forEach(k=>{const rows=gm[k].sort((a,b)=>b[1]-a[1]),s=rows.reduce((a,x)=>a+x[1],0);row(t3,['',k,f1(s)],'tt');rows.forEach(([c,v])=>row(t3,[c,MP(c).denumire||c,f1(v)]));a3+=s;});
      row(t3,['','TOTAL carne',f1(a3)],'tt');c2.append(d3);}
    // DREAPTA
    const g={};Object.entries(ing).forEach(([c,v])=>{const k=String(MP(c).categorie||'').trim()||'Fără categorie';(g[k]=g[k]||[]).push([c,v]);});
    const cats=Object.keys(g).sort((a,b)=>a==='Fără categorie'?1:b==='Fără categorie'?-1:a.localeCompare(b));
    if(!cats.length)c3.innerHTML='<div class="glass pnl mb"><span class="mut">Niciun ingredient (introduceți „Necesar” în Plan pentru săptămâna aleasă).</span></div>';
    cats.forEach(k=>{const rows=g[k].sort((a,b)=>b[1]-a[1]),kg=rows.reduce((a,x)=>a+x[1],0),cs=rows.reduce((a,x)=>a+x[1]*(+MP(x[0]).pret_kg||0),0),d=card('k:'+k,k,f1(kg)+' kg · '+(+cs.toFixed(2))+' lei'),t=tbl(d,['Cod','Ingredient','kg','Cost lei']);
      rows.forEach(([c,v])=>row(t,[c,MP(c).denumire||c,+v.toFixed(2),+(v*(+MP(c).pret_kg||0)).toFixed(2)]));row(t,['','TOTAL',+kg.toFixed(2),+cs.toFixed(2)],'tt');c3.append(d);});
    mutabil([c1,c2,c3],{key:'necesar'});}
  $('y').onchange=()=>{Y=+$('y').value;if(W>nSapt(Y))W=nSapt(Y);opts();draw();};$('w').onchange=()=>{W=+$('w').value;draw();};$('pv').onclick=()=>nav(-1);$('nx').onclick=()=>nav(1);$('hz').onchange=draw;
  $('rl').onclick=async()=>{try{[PL,R,M,RS]=(await Promise.all(['Plan','Retete','MateriiPrime','ReteteSemi'].map(list))).map(x=>x.rows);draw();}catch(e){alert(e.message);}};
  opts();draw();}
