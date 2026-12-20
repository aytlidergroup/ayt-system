import{list,del}from'../../js/api.js';
import{nd}from'../../js/utile.js';
import{gaseste}from'../../js/cautare.js';
import{editor}from'../../js/factura.js';
export async function render(el,u){
  let H,L;try{[H,L]=(await Promise.all(['FacturiIntrate','FacturiLinii'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Facturi furnizori</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  const $=i=>el.querySelector('#'+i);
  function lista(){el.innerHTML='<h2>Facturi furnizori</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="f" placeholder="furnizor, număr, CIF…"></label><label>De la<input type="date" id="a"></label><label>Până la<input type="date" id="b"></label><button class="btn p" id="nou">+ Factură nouă</button><span class="mut" id="n"></span></div><div class="sc mt"><table class="tb" id="t"></table></div></div><div id="ed" class="mt"></div>';
    const draw=()=>{const a=$('a').value,b=$('b').value,cnt={};L.forEach(x=>cnt[x.factura]=(cnt[x.factura]||0)+1);
      const R=gaseste(H.filter(h=>(!a||nd(h.data_factura)>=a)&&(!b||nd(h.data_factura)<=b)),$('f').value,h=>[h.furnizor,h.nr_factura,h.cif_furnizor].join(' ')).sort((x,y)=>nd(y.data_factura).localeCompare(nd(x.data_factura))||String(y.nr_factura).localeCompare(String(x.nr_factura)));
      $('n').textContent=R.length+' / '+H.length+' facturi';const t=$('t');t.innerHTML='<thead><tr><th>Data</th><th>Nr. factură</th><th>Furnizor</th><th>CIF</th><th class="r" data-s>Total</th><th>Monedă</th><th class="r" data-s>Linii</th><th>Scadent</th><th class="n"></th></tr></thead><tbody></tbody>';
      if(!R.length)t.tBodies[0].innerHTML='<tr><td colspan="9" class="mut">Nicio factură.</td></tr>';
      R.forEach(h=>{const tr=document.createElement('tr');tr.className='clk';tr.innerHTML='<td></td><td></td><td></td><td></td><td class="r"></td><td></td><td class="r"></td><td></td><td class="n"><button class="x" title="Șterge factura">✕</button></td>';const c=tr.children;
        c[0].textContent=nd(h.data_factura);c[1].textContent=h.nr_factura;c[2].textContent=h.furnizor;c[3].textContent=h.cif_furnizor;c[4].textContent=h.total_factura;c[5].textContent=h.moneda;c[6].textContent=cnt[h.id]||0;c[7].textContent=nd(h.scadent_la);
        tr.onclick=e=>{if(e.target.closest('.x'))return;detaliu(h);};
        c[8].firstChild.onclick=async()=>{if(!confirm('Ștergeți factura '+(h.nr_factura||'')+' ('+(h.furnizor||'')+') cu toate liniile?'))return;try{for(const x of L.filter(x=>String(x.factura)===String(h.id))){await del('FacturiLinii',x.id);L.splice(L.indexOf(x),1);}await del('FacturiIntrate',h.id);H.splice(H.indexOf(h),1);draw();}catch(er){alert(er.message);}};t.tBodies[0].append(tr);});};
    ['f','a','b'].forEach(i=>$(i).oninput=draw);$('nou').onclick=()=>detaliu(null);draw();}
  function detaliu(h){el.innerHTML='<h2>Factură furnizor</h2><div class="glass pnl"><div class="bar"><button class="btn s" id="bk" type="button">← Înapoi la listă</button><b class="gr" id="tt"></b></div></div><div id="ed" class="mt"></div>';
    $('tt').textContent=h?(h.furnizor||'')+' · '+(h.nr_factura||''):'Factură nouă';$('bk').onclick=lista;
    const ed=editor($('ed'),{H,L,u,onSaved:r=>{$('tt').textContent=(r.furnizor||'')+' · '+(r.nr_factura||'');},onDeleted:()=>lista()});
    if(h)ed.set({...h,data_factura:nd(h.data_factura),scadent_la:nd(h.scadent_la)},L.filter(x=>String(x.factura)===String(h.id)).sort((a,b)=>(+a.nr_crt||0)-(+b.nr_crt||0)).map(x=>({...x,prod:x.prod instanceof Date||/^\d{4}-\d\d-\d\d/.test(String(x.prod))?nd(x.prod):x.prod,exp:x.exp instanceof Date||/^\d{4}-\d\d-\d\d/.test(String(x.exp))?nd(x.exp):x.exp})));
    else ed.reset();}
  lista();}
