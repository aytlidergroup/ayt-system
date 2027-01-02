import{list,save,del}from'../../js/api.js';
import{nd}from'../../js/utile.js';
import{expr}from'../../js/transari_calc.js';
import{iso,add,luniN,nSapt,isoWeek,zm}from'../../js/saptamani.js';
import{ZILE,ZE,sintezaFurnizor,txtUm,esteCarcas,eAnimal}from'../../js/furnizori.js';
import{combo}from'../../js/cautare.js';
import{mutabil}from'../../js/mutare.js';
const SH=['ComenziFurnizori','Furnizori','Articole','Receptii','ReceptiiLinii','IntrariAnimale','IntrariAnimaleLinii'];
export async function render(el,u){
  let CF,FU,AR,R,RL,IA,IL;
  const load=async()=>{[CF,FU,AR,R,RL,IA,IL]=(await Promise.all(SH.map(list))).map(x=>x.rows);};
  try{await load();}catch(e){el.innerHTML='<h2>Comenzi materii prime</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs și Stoc.gs, rulați migrareArticole(), apoi „New version”.';return;}
  el.innerHTML='<h2>Comenzi materii prime</h2><div class="glass pnl"><div class="bar"><label>An<select id="y"></select></label><label class="gr">Săptămâna<select id="w"></select></label><button class="btn s" id="pv">◀</button><button class="btn s" id="nx">▶</button><button class="btn" id="rl">↻</button></div><div class="bar mt"><label class="gr">Furnizor<div id="cf"></div></label><button class="btn" id="af" type="button">Adaugă în săptămână</button><button class="btn p" id="nf" type="button">+ Furnizor nou</button></div><div id="nfw" class="mt" hidden></div><p class="mut">Produsele se aleg din catalogul unic (Admin › Articole). Pentru fiecare produs alegeți unitatea: <b>kg</b> sau <b>buc</b> (animalele se comandă în buc). „Primit” vine din recepțiile confirmate și din intrările de animale înregistrate final. Se acceptă și sume (ex. 100+50).</p></div><div id="lst"></div><datalist id="mpl"></datalist><datalist id="mpc"></datalist>';
  const $=i=>el.querySelector('#'+i),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const now=isoWeek(iso(new Date()));let Y=now.y,W=now.n,cur=null,extra=new Set();const tm={};
  const wk=()=>luniN(Y,W),A=()=>{const m={};AR.forEach(a=>m[a.id]=a);return m;},eti=a=>a.cod+' · '+a.denumire;
  const act=()=>AR.filter(a=>a.activ!=='Inactiv').sort((x,y)=>(eAnimal(y)-eAnimal(x))||String(x.denumire).localeCompare(String(y.denumire)));
  const sapt=()=>CF.filter(r=>nd(r.saptamana)===wk()&&String(r.furnizor_id)!=='');
  function listeaza(){$('mpc').innerHTML=act().map(a=>'<option value="'+esc(eti(a))+'">').join('');$('mpl').innerHTML=act().filter(a=>!eAnimal(a)).map(a=>'<option value="'+esc(eti(a))+'">').join('');}listeaza();
  const known=()=>FU.filter(f=>f.activ!=='Inactiv').sort((a,b)=>String(a.nume).localeCompare(String(b.nume)));
  const cf=combo($('cf'),{items:known(),text:x=>x.nume,placeholder:'Căutați sau alegeți furnizorul…',onPick:x=>cur=x});
  function opts(){$('y').innerHTML=[now.y-1,now.y,now.y+1].map(y=>'<option>'+y+'</option>').join('');$('y').value=Y;let h='';for(let n=1;n<=nSapt(Y);n++){const m=luniN(Y,n);h+='<option value="'+n+'">S'+n+' · '+zm(m)+' – '+zm(add(m,6))+'</option>';}$('w').innerHTML=h;if(W>nSapt(Y))W=nSapt(Y);$('w').value=W;}
  function nav(d){let n=W+d,y=Y;if(n<1){y--;n=nSapt(y);}else if(n>nSapt(y)){y++;n=1;}Y=y;W=n;extra=new Set();opts();draw();}
  const tot=r=>ZILE.reduce((a,z)=>a+(+r[z]||0),0);
  const saveRow=r=>{clearTimeout(tm[r.id]);tm[r.id]=setTimeout(async()=>{try{await save('ComenziFurnizori',r);}catch(e){alert(e.message);}},350);};
  const linie=(F,a)=>{const r={id:wk()+'|'+F.id+'|'+a.id,saptamana:wk(),furnizor_id:F.id,articol_id:a.id,furnizor:F.nume,produs:a.denumire,cod_materie:a.cod};ZILE.forEach(z=>r[z]='');r.observatii='';r.um=eAnimal(a)||a.um_baza==='BUC'?'buc':'kg';r.kg_buc='';return r;};
  function draw(){const lst=$('lst');lst.innerHTML='';const a0=wk(),b0=add(a0,6),R0=sapt(),M=A(),ids=[...new Set([...R0.map(r=>String(r.furnizor_id)),...extra])];
    const names=ids.map(i=>FU.find(f=>String(f.id)===i)).filter(Boolean).sort((x,y)=>String(x.nume).localeCompare(String(y.nume)));
    if(!names.length)lst.innerHTML='<div class="glass pnl mt"><span class="mut">Nicio comandă în această săptămână. Alegeți un furnizor sus și apăsați „Adaugă în săptămână”.</span></div>';
    names.forEach(F=>{const p=document.createElement('div'),car=esteCarcas(F.carcas);p.className='glass pnl mt';p.dataset.mid='f:'+F.id;
      p.innerHTML='<div class="hd"><b></b><button class="btn s d" type="button" title="Elimină furnizorul din săptămână">🗑 Elimină</button></div><p class="mut sm"></p><div class="bar"><label class="gr">Produs nou<div data-pc="1"></div></label><button class="btn p s" type="button">+ Adaugă produs</button></div><div class="sc mt"><table class="tb ed"></table></div>';
      p.querySelector('b').textContent=F.nume+(F.cif?' · CIF '+F.cif:'')+(car?' · animale':'');const t=p.querySelector('table'),sm=p.querySelector('.sm');
      const rez=()=>{const rr=sapt().filter(r=>String(r.furnizor_id)===String(F.id)),s=sintezaFurnizor({F,R,RL,IA,IL,a:a0,b:b0,rows:rr});
        sm.textContent='Comandat '+txtUm(s.ordKg,s.ordBuc)+' · Primit '+txtUm(s.primKg,s.primBuc)+' · Rămas '+txtUm(s.ramKg,s.ramBuc)+(s.et.length?' · '+s.et.join(', '):' · nimic primit încă');sm.style.color=(s.ordKg+s.ordBuc)>0&&!s.ramKg&&!s.ramBuc?'var(--ok)':'';return s;};
      function tab(){const rr=sapt().filter(r=>String(r.furnizor_id)===String(F.id)).sort((x,y)=>String((M[x.articol_id]||{}).denumire).localeCompare(String((M[y.articol_id]||{}).denumire))),s=rez();
        t.innerHTML='<thead><tr><th>Produs</th><th>UM</th>'+ZILE.map((z,i)=>'<th class="r">'+ZE[i]+' '+zm(add(a0,i))+'</th>').join('')+'<th class="r">Total</th><th class="r" title="Din recepții confirmate și animale înregistrate final">Primit</th><th class="r">kg/buc</th><th>Observații</th><th class="n"></th></tr></thead><tbody></tbody>';
        if(!rr.length)t.tBodies[0].innerHTML='<tr><td colspan="14" class="mut">Adăugați produse cu câmpul de mai sus.</td></tr>';
        rr.forEach(r=>{const ar=M[r.articol_id]||{},tr=document.createElement('tr');tr.innerHTML='<td></td><td><select style="width:74px"><option value="kg">kg</option><option value="buc">buc</option></select></td>'+ZILE.map(()=>'<td class="r"><input inputmode="decimal" style="width:62px;text-align:right"></td>').join('')+'<td class="r"></td><td class="r"></td><td class="r"><input inputmode="decimal" style="width:64px;text-align:right" placeholder="—"></td><td><input style="min-width:180px"></td><td class="n"><button class="x" type="button" title="Șterge produsul">✕</button></td>';const c=tr.children;
          c[0].textContent=ar.cod?eti(ar):(r.produs||'?');const um=c[1].firstChild,tc=c[9],pc=c[10],kb=c[11].firstChild,ob=c[12].firstChild,an=eAnimal(ar);if(an)r.um='buc';um.value=r.um==='buc'?'buc':'kg';um.disabled=an;ob.value=r.observatii||'';kb.value=r.kg_buc??'';kb.disabled=um.value!=='buc'||an;
          const refP=()=>{const o=sintezaFurnizor({F,R,RL,IA,IL,a:a0,b:b0,rows:[r]}).produse[0];pc.textContent=o.potrivit?(+o.v.toFixed(2))+' '+o.um:'—';pc.title=o.potrivit?'':'Nimic primit încă pentru acest produs';};
          const sh=()=>{tc.textContent=tot(r)?(+tot(r).toFixed(2))+' '+um.value:'';};sh();refP();
          ZILE.forEach((z,i)=>{const x=c[i+2].firstChild;x.value=r[z]===''||r[z]==null?'':r[z];x.onchange=()=>{const v=expr(x.value);if(Number.isNaN(v)){x.value=r[z]??'';return;}r[z]=v===null?'':v;x.value=r[z];sh();saveRow(r);refP();rez();};});
          um.onchange=()=>{r.um=um.value;kb.disabled=um.value!=='buc';sh();saveRow(r);refP();rez();};
          kb.onchange=()=>{const v=expr(kb.value);if(Number.isNaN(v)){kb.value=r.kg_buc??'';return;}r.kg_buc=v===null?'':v;kb.value=r.kg_buc;saveRow(r);refP();rez();};
          ob.onchange=()=>{r.observatii=ob.value.trim();saveRow(r);};
          c[13].firstChild.onclick=async()=>{if(!confirm('Ștergeți produsul „'+(ar.denumire||r.produs)+'” din comandă?'))return;try{await del('ComenziFurnizori',r.id);CF.splice(CF.indexOf(r),1);tab();}catch(e){alert(e.message);}};t.tBodies[0].append(tr);});}
      let pa=null;const mkc=()=>{const h=p.querySelector('[data-pc]');h.innerHTML='';pa=null;combo(h,{items:car?act():act().filter(a=>!eAnimal(a)),text:eti,placeholder:'căutați produsul (cod sau nume)…',onPick:a=>{pa=a;}});};mkc();
      p.querySelectorAll('button')[1].onclick=async()=>{const a=pa;if(!a){alert('Căutați și alegeți un produs din catalog (dacă lipsește, adăugați-l în Admin › Catalog › Articole).');return;}
        if(sapt().some(r=>String(r.furnizor_id)===String(F.id)&&String(r.articol_id)===String(a.id))){alert('Produsul este deja în comandă.');return;}const r=linie(F,a);try{await save('ComenziFurnizori',r);CF.push(r);mkc();extra.delete(String(F.id));tab();}catch(e){alert(e.message);}};
      p.querySelector('.d').onclick=async()=>{if(!confirm('Eliminați furnizorul „'+F.nume+'” și toate produsele lui din această săptămână?'))return;try{for(const r of sapt().filter(x=>String(x.furnizor_id)===String(F.id))){await del('ComenziFurnizori',r.id);CF.splice(CF.indexOf(r),1);}extra.delete(String(F.id));draw();}catch(e){alert(e.message);}};
      tab();lst.append(p);});
    mutabil([lst],{key:'comenzi-furnizori'});}
  $('af').onclick=()=>{if(!cur){alert('Alegeți un furnizor din listă (sau creați unul nou).');return;}extra.add(String(cur.id));draw();};
  $('nf').onclick=()=>{const w=$('nfw');w.hidden=false;w.innerHTML='<div class="bar"><label class="gr">Nume furnizor<input id="n1"></label><label>CIF (opțional)<input id="n2" style="width:130px"></label><label class="gr">Alte nume pe factură (opțional, separate prin virgulă)<input id="n3"></label><label class="chk"><span>Aduce animale (carcas)</span><input type="checkbox" id="n6"></label><button class="btn p" id="n4" type="button">Creează</button></div><div class="err" id="n5"></div>';
    $('n4').onclick=async()=>{const nm=$('n1').value.trim();if(!nm){$('n5').textContent='Introduceți numele.';return;}const r={nume:nm,cif:$('n2').value.trim(),alias:$('n3').value.trim(),carcas:$('n6').checked?'TRUE':'',activ:'Activ'};
      try{const rs=await save('Furnizori',r);r.id=rs.id;FU.push(r);extra.add(String(r.id));w.hidden=true;cf.setItems(known());draw();}catch(e){$('n5').textContent=e.message;}};};
  $('y').onchange=()=>{Y=+$('y').value;extra=new Set();if(W>nSapt(Y))W=nSapt(Y);opts();draw();};$('w').onchange=()=>{W=+$('w').value;extra=new Set();draw();};$('pv').onclick=()=>nav(-1);$('nx').onclick=()=>nav(1);
  $('rl').onclick=async()=>{try{await load();listeaza();cf.setItems(known());draw();}catch(e){alert(e.message);}};
  opts();draw();}
