// Factură furnizor: formular de editare (antet + linii) folosit la scanare și în lista de facturi
import{save,saveMany,del}from'./api.js';
import{normName}from'./locatii.js';
export const CAMP=[['nr_crt','Nr.',50],['produs','Produs',null],['um','UM',58],['cant','Cant.',76],['pret','Preț',80],['valoare','Valoare',88],['tva','TVA',76],['lot','Lot',86],['prod','Prod.',94],['exp','Exp.',94]];
export const ANTET=[['furnizor','Furnizor','text'],['cif_furnizor','CIF furnizor','text'],['client','Client','text'],['cif_client','CIF client','text'],['nr_factura','Număr factură','text'],['data_factura','Data facturii','date'],['scadent_la','Scadent la','date'],['moneda','Moneda','text'],['total_factura','Total factură','text']];
export const nr=s=>{const t=String(s??'').trim().replace(/\s+/g,'').replace(',','.');return t!==''&&!isNaN(+t)?+t:String(s??'').trim();};
export const linieGoala=i=>({nr_crt:String(i||''),produs:'',um:'',cant:'',pret:'',valoare:'',tva:'',lot:'',prod:'',exp:''});
export function comprima(blob,maxW=1800,q=.86){return createImageBitmap(blob).then(b=>{const sc=b.width>maxW?maxW/b.width:1,c=document.createElement('canvas');c.width=Math.round(b.width*sc);c.height=Math.round(b.height*sc);c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',q));});}
export const b64=blob=>new Promise((ok,err)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=err;r.readAsDataURL(blob);});
// o: {H, L (tabelele încărcate), u (utilizator), onSaved(row,lines), onDeleted(id)}
export function editor(host,o){
  let inv={},lines=[linieGoala(1)];const H=o.H,L=o.L;
  host.innerHTML='<div class="glass pnl"><div class="bar" id="ah"></div><div class="sc mt"><table class="tb ed" id="lt"></table></div><div class="bar mt"><button class="btn" id="add" type="button">+ Rând</button><button class="btn p" id="sv" type="button">Salvează factura</button><button class="btn d" id="dl" type="button" hidden>Șterge factura</button><span class="mut gr" id="st"></span></div></div>';
  const $=i=>host.querySelector('#'+i),st=(t,bad)=>{$('st').textContent=t;$('st').style.color=bad?'var(--err)':'';};
  const ah=$('ah');ANTET.forEach(([k,l,t])=>{const lb=document.createElement('label');lb.className='gr';lb.style.minWidth='150px';lb.append(l);const i=document.createElement('input');i.type=t;i.dataset.k=k;lb.append(i);ah.append(lb);});
  const inp=k=>ah.querySelector('[data-k="'+k+'"]');
  const cite=()=>{const h={};ANTET.forEach(([k])=>h[k]=inp(k).value.trim());return h;};
  const sumv=()=>lines.reduce((a,l)=>a+(+nr(l.valoare)||0),0);
  const info=()=>{$('st').style.color='';$('st').textContent='Σ valoare linii: '+(+sumv().toFixed(2))+(inp('total_factura').value?' · Total factură: '+inp('total_factura').value:'');};
  function draw(){const t=$('lt');t.innerHTML='<thead><tr><th class="n">#</th>'+CAMP.map(c=>'<th>'+c[1]+'</th>').join('')+'<th class="n"></th></tr></thead><tbody></tbody>';
    lines.forEach((l,i)=>{const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td>'+CAMP.map(()=>'<td><input></td>').join('')+'<td class="n"><button class="x" type="button" title="Șterge rândul">✕</button></td>';tr.children[0].textContent=i+1;
      CAMP.forEach(([k,,w],j)=>{const x=tr.children[j+1].firstChild;x.value=l[k]??'';x.style.width=w?w+'px':'100%';if(!w)x.style.minWidth='220px';x.oninput=()=>{l[k]=x.value;if(k==='valoare')info();};});
      tr.lastChild.firstChild.onclick=()=>{lines.splice(i,1);if(!lines.length)lines.push(linieGoala(1));draw();info();};t.tBodies[0].append(tr);});}
  $('add').onclick=()=>{lines.push(linieGoala(lines.length+1));draw();const t=$('lt'),r=t.tBodies[0].lastChild;if(r)r.children[2].firstChild.focus();};
  async function salveaza(){const h=cite();if(!h.furnizor&&!h.nr_factura){st('Completați cel puțin furnizorul sau numărul facturii.',1);return;}
    const dup=h.nr_factura?H.find(x=>String(x.id)!==String(inv.id)&&String(x.nr_factura)===h.nr_factura&&normName(x.furnizor)===normName(h.furnizor)):null;
    if(dup&&!confirm('Există deja o factură cu același număr și același furnizor. Salvați oricum (duplicat)?'))return;
    if(inv.receptie_id&&!confirm('Factura are o recepție confirmată în stoc. Modificarea ei nu schimbă stocul (redeschideți recepția pentru asta). Continuați?'))return;
    const id=inv.id||('F'+Date.now().toString(36)),row={furnizor_id:inv.furnizor_id||'',receptie_id:inv.receptie_id||'',id,...h,total_factura:nr(h.total_factura),creat:inv.creat||new Date().toISOString().slice(0,16).replace('T',' '),utilizator:inv.utilizator||o.u.utilizator};
    const ls=lines.filter(l=>CAMP.some(([k])=>k!=='nr_crt'&&String(l[k]??'').trim()!=='')).map((l,i)=>({id:id+'|'+(i+1),factura:id,nr_crt:String(l.nr_crt||i+1),produs:l.produs||'',um:l.um||'',cant:nr(l.cant),pret:nr(l.pret),valoare:nr(l.valoare),tva:nr(l.tva),lot:l.lot||'',prod:l.prod||'',exp:l.exp||''}));
    $('sv').disabled=true;st('Se salvează…');
    try{await save('FacturiIntrate',row);const keep=new Set(ls.map(x=>x.id));for(const x of L.filter(x=>String(x.factura)===id&&!keep.has(String(x.id)))){await del('FacturiLinii',x.id);L.splice(L.indexOf(x),1);}
      if(ls.length)await saveMany('FacturiLinii',ls);
      const e1=H.find(x=>String(x.id)===id);if(e1)Object.assign(e1,row);else H.push(row);ls.forEach(l=>{const e2=L.find(x=>String(x.id)===l.id);if(e2)Object.assign(e2,l);else L.push(l);});
      inv=row;$('dl').hidden=false;st('Salvat ✓ ('+ls.length+' linii)');if(o.onSaved)o.onSaved(row,ls);}
    catch(e){st('Eroare: '+e.message,1);}finally{$('sv').disabled=false;}}
  async function sterge(){if(!inv.id||!confirm('Ștergeți factura '+(inv.nr_factura||'')+' ('+(inv.furnizor||'')+') cu toate liniile?'))return;
    try{for(const x of L.filter(x=>String(x.factura)===String(inv.id))){await del('FacturiLinii',x.id);L.splice(L.indexOf(x),1);}await del('FacturiIntrate',inv.id);const h=H.find(x=>String(x.id)===String(inv.id));if(h)H.splice(H.indexOf(h),1);const id=inv.id;inv={};if(o.onDeleted)o.onDeleted(id);}
    catch(e){st('Eroare: '+e.message,1);}}
  $('sv').onclick=salveaza;$('dl').onclick=sterge;ah.addEventListener('input',e=>{if(e.target.dataset.k==='total_factura')info();});
  const api={set(i,ls){inv={...i};ANTET.forEach(([k])=>{inp(k).value=i&&i[k]!=null?i[k]:'';});lines=(ls&&ls.length?ls:[linieGoala(1)]).map(l=>({...linieGoala(),...l}));$('dl').hidden=!inv.id;draw();info();},reset(){api.set({moneda:'RON'},[]);}};
  api.reset();return api;}
