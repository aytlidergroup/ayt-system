import{list,save,del}from'../../js/api.js';
import{nd,eticheta}from'../../js/utile.js';
import{expr}from'../../js/transari_calc.js';
import{iso,add,luniN,nSapt,isoWeek,zm}from'../../js/saptamani.js';
import{ZILE,ZE,primit,kgProdus}from'../../js/furnizori.js';
import{combo}from'../../js/cautare.js';
import{mutabil}from'../../js/mutare.js';
export async function render(el,u){
  let CF,FU,M,H,L;
  try{[CF,FU,M,H,L]=(await Promise.all(['ComenziFurnizori','Furnizori','MateriiPrime','FacturiIntrate','FacturiLinii'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Comenzi materii prime</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Comenzi materii prime</h2><div class="glass pnl"><div class="bar"><label>An<select id="y"></select></label><label class="gr">Săptămâna<select id="w"></select></label><button class="btn s" id="pv">◀</button><button class="btn s" id="nx">▶</button><button class="btn" id="rl">↻</button></div><div class="bar mt"><label class="gr">Furnizor<div id="cf"></div></label><button class="btn" id="af" type="button">Adaugă în săptămână</button><button class="btn p" id="nf" type="button">+ Furnizor nou</button></div><div id="nfw" class="mt" hidden></div><p class="mut">Scrieți câte kg trebuie în fiecare zi (se acceptă și sume, ex. 100+50). Totalul și ce a venit pe facturi se calculează automat.</p></div><div id="lst"></div><datalist id="mpl"></datalist>';
  const $=i=>el.querySelector('#'+i),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const now=isoWeek(iso(new Date()));let Y=now.y,W=now.n,cur=null,extra=new Set();const tm={};
  const wk=()=>luniN(Y,W),sapt=()=>CF.filter(r=>nd(r.saptamana)===wk());
  $('mpl').innerHTML=M.map(m=>'<option value="'+esc(eticheta(m))+'">').join('');
  const known=()=>{const s=new Map();FU.forEach(f=>s.set(f.nume,{nume:f.nume}));H.forEach(h=>{if(h.furnizor&&!s.has(h.furnizor))s.set(h.furnizor,{nume:h.furnizor});});CF.forEach(r=>{if(r.furnizor&&!s.has(r.furnizor))s.set(r.furnizor,{nume:r.furnizor});});return[...s.values()].sort((a,b)=>String(a.nume).localeCompare(String(b.nume)));};
  const cf=combo($('cf'),{items:known(),text:x=>x.nume,placeholder:'Căutați sau alegeți furnizorul…',onPick:x=>cur=x});
  function opts(){$('y').innerHTML=[now.y-1,now.y,now.y+1].map(y=>'<option>'+y+'</option>').join('');$('y').value=Y;let h='';for(let n=1;n<=nSapt(Y);n++){const m=luniN(Y,n);h+='<option value="'+n+'">S'+n+' · '+zm(m)+' – '+zm(add(m,6))+'</option>';}$('w').innerHTML=h;if(W>nSapt(Y))W=nSapt(Y);$('w').value=W;}
  function nav(d){let n=W+d,y=Y;if(n<1){y--;n=nSapt(y);}else if(n>nSapt(y)){y++;n=1;}Y=y;W=n;extra=new Set();opts();draw();}
  const tot=r=>ZILE.reduce((a,z)=>a+(+r[z]||0),0);
  const saveRow=r=>{clearTimeout(tm[r.id]);tm[r.id]=setTimeout(async()=>{try{await save('ComenziFurnizori',r);}catch(e){alert(e.message);}},350);};
  const linie=(f,p,cod)=>{const r={id:wk()+'|'+f+'|'+p,saptamana:wk(),furnizor:f,produs:p,cod_materie:cod||''};ZILE.forEach(z=>r[z]='');r.observatii='';return r;};
  function draw(){const lst=$('lst');lst.innerHTML='';const a=wk(),b=add(a,6),R=sapt(),names=[...new Set([...R.map(r=>r.furnizor),...extra])].sort();
    if(!names.length)lst.innerHTML='<div class="glass pnl mt"><span class="mut">Nicio comandă în această săptămână. Alegeți un furnizor sus și apăsați „Adaugă în săptămână”.</span></div>';
    names.forEach(nume=>{const F=FU.find(x=>x.nume===nume)||null,p=document.createElement('div');p.className='glass pnl mt';p.dataset.mid='f:'+nume;
      p.innerHTML='<div class="hd"><b></b><span class="mut sm"></span><button class="btn s d" type="button" title="Elimină furnizorul din săptămână">🗑 Elimină</button></div><div class="bar"><label class="gr">Produs nou<input list="mpl" placeholder="cod sau denumire materie primă…"></label><button class="btn p s" type="button">+ Adaugă produs</button></div><div class="sc mt"><table class="tb ed"></table></div>';
      p.querySelector('b').textContent=nume+(F&&F.cif?' · CIF '+F.cif:'');
      const t=p.querySelector('table'),sm=p.querySelector('.sm');
      const rez=()=>{const rr=sapt().filter(r=>r.furnizor===nume),ord=rr.reduce((s,r)=>s+tot(r),0),pr=primit({F,nume,H,L,a,b}),ram=Math.max(0,ord-pr.kg);sm.textContent='Comandat '+(+ord.toFixed(2))+' kg · Primit '+(+pr.kg.toFixed(2))+' kg · Rămas '+(+ram.toFixed(2))+' kg · '+pr.hs.length+' facturi'+(pr.alte?' ('+pr.alte+' linii în altă UM)':'');sm.style.color=ord>0&&ram===0?'var(--ok)':'';return pr;};
      function tab(){const rr=sapt().filter(r=>r.furnizor===nume),pr=rez();
        t.innerHTML='<thead><tr><th>Produs</th>'+ZILE.map((z,i)=>'<th class="r" data-s>'+ZE[i]+' '+zm(add(a,i))+'</th>').join('')+'<th class="r" data-s>Total</th><th class="r" data-s title="Potrivit după numele produsului din factură">Primit</th><th>Observații</th><th class="n"></th></tr></thead><tbody></tbody>';
        if(!rr.length)t.tBodies[0].innerHTML='<tr><td colspan="12" class="mut">Adăugați produse cu câmpul de mai sus.</td></tr>';
        rr.forEach(r=>{const tr=document.createElement('tr');tr.innerHTML='<td></td>'+ZILE.map(()=>'<td class="r"><input inputmode="decimal" style="width:66px;text-align:right"></td>').join('')+'<td class="r"></td><td class="r"></td><td><input style="min-width:200px"></td><td class="n"><button class="x" type="button" title="Șterge produsul">✕</button></td>';const c=tr.children;
          c[0].textContent=(r.cod_materie?r.cod_materie+' · ':'')+r.produs;const tc=c[8],pc=c[9],ob=c[10].firstChild;ob.value=r.observatii||'';
          const kp=kgProdus(pr.ls,r.produs);pc.textContent=kp===null?'—':+kp.toFixed(2);tc.textContent=tot(r)||'';
          ZILE.forEach((z,i)=>{const x=c[i+1].firstChild;x.value=r[z]===''||r[z]==null?'':r[z];x.onchange=()=>{const v=expr(x.value);if(Number.isNaN(v)){x.value=r[z]??'';return;}r[z]=v===null?'':v;x.value=r[z];tc.textContent=tot(r)||'';saveRow(r);rez();};});
          ob.onchange=()=>{r.observatii=ob.value.trim();saveRow(r);};
          c[11].firstChild.onclick=async()=>{if(!confirm('Ștergeți produsul „'+r.produs+'” din comandă?'))return;try{await del('ComenziFurnizori',r.id);CF.splice(CF.indexOf(r),1);tab();}catch(e){alert(e.message);}};t.tBodies[0].append(tr);});}
      const inp=p.querySelector('input[list]');
      p.querySelectorAll('button')[1].onclick=async()=>{const v=inp.value.trim();if(!v)return;const m=M.find(x=>eticheta(x)===v)||M.find(x=>String(x.denumire)===v),prod=m?m.denumire:v,cod=m?m.cod:'',id=wk()+'|'+nume+'|'+prod;
        if(CF.some(r=>String(r.id)===id)){alert('Produsul este deja în comandă.');return;}const r=linie(nume,prod,cod);try{await save('ComenziFurnizori',r);CF.push(r);inp.value='';extra.delete(nume);tab();}catch(e){alert(e.message);}};
      p.querySelector('.d').onclick=async()=>{if(!confirm('Eliminați furnizorul „'+nume+'” și toate produsele lui din această săptămână?'))return;try{for(const r of sapt().filter(x=>x.furnizor===nume)){await del('ComenziFurnizori',r.id);CF.splice(CF.indexOf(r),1);}extra.delete(nume);draw();}catch(e){alert(e.message);}};
      tab();lst.append(p);});
    mutabil([lst],{key:'comenzi-furnizori'});}
  $('af').onclick=()=>{if(!cur){alert('Alegeți un furnizor din listă (sau creați unul nou).');return;}extra.add(cur.nume);draw();};
  $('nf').onclick=()=>{const w=$('nfw');w.hidden=false;w.innerHTML='<div class="bar"><label class="gr">Nume furnizor<input id="n1"></label><label>CIF (opțional)<input id="n2" style="width:130px"></label><label class="gr">Alte nume pe factură (opțional, separate prin virgulă)<input id="n3"></label><button class="btn p" id="n4" type="button">Creează</button></div><div class="err" id="n5"></div>';
    $('n4').onclick=async()=>{const nm=$('n1').value.trim();if(!nm){$('n5').textContent='Introduceți numele.';return;}if(FU.some(f=>f.nume===nm)){$('n5').textContent='Furnizorul există deja.';return;}const r={nume:nm,cif:$('n2').value.trim(),alias:$('n3').value.trim()};
      try{await save('Furnizori',r);FU.push(r);extra.add(nm);w.hidden=true;cf.setItems(known());draw();}catch(e){$('n5').textContent=e.message;}};};
  $('y').onchange=()=>{Y=+$('y').value;extra=new Set();if(W>nSapt(Y))W=nSapt(Y);opts();draw();};$('w').onchange=()=>{W=+$('w').value;extra=new Set();draw();};$('pv').onclick=()=>nav(-1);$('nx').onclick=()=>nav(1);
  $('rl').onclick=async()=>{try{[CF,FU,M,H,L]=(await Promise.all(['ComenziFurnizori','Furnizori','MateriiPrime','FacturiIntrate','FacturiLinii'].map(list))).map(x=>x.rows);cf.setItems(known());draw();}catch(e){alert(e.message);}};
  opts();draw();}
