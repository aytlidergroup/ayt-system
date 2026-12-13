import{list}from'../js/api.js';
import{nd,today}from'../js/utile.js';
import{gaseste}from'../js/cautare.js';
async function copiaza(t){try{await navigator.clipboard.writeText(t);return true;}catch(e){const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy');}catch(x){}a.remove();return ok;}}
export async function render(el,u,_s,data){
  const[P,SC]=data||(await Promise.all(['Produse','Scanari'].map(list))).map(x=>x.rows);
  el.innerHTML='<h2>Facturi</h2><div class="glass pnl"><div class="bar"><label>Data<input type="date" id="d"></label><button class="btn" id="rl">↻ Reîncarcă</button></div></div><div id="w"></div>';
  const $=i=>el.querySelector('#'+i);$('d').value=render.d||today();
  const key=()=>'cp:'+$('d').value,cop=()=>{try{return new Set(JSON.parse(localStorage.getItem(key())||'[]'));}catch(e){return new Set();}};
  const salv=s=>{try{localStorage.setItem(key(),JSON.stringify([...s]));}catch(e){}};
  const ofDay=()=>SC.filter(s=>s.tip==='iesire'&&nd(s.data)===$('d').value);
  function lista(){const all=ofDay(),c=cop(),names=[...new Set(all.map(s=>s.client))];
    $('w').innerHTML='<div class="glass pnl mt"><div class="bar"><label class="gr">Căutare client<input id="f" placeholder="Scrieți orice parte din nume…"></label><span class="mut" id="n"></span></div><div class="sc mt"><table class="tb" id="t"></table></div></div>';
    const draw=()=>{const L=gaseste(names,$('f').value);$('n').textContent=L.length+' / '+names.length+' clienți';const t=$('t');
      t.innerHTML='<thead><tr><th>Client</th><th class="r">Cutii</th><th class="r">Kg</th><th>Copiate</th></tr></thead><tbody></tbody>';
      if(!names.length){t.tBodies[0].innerHTML='<tr><td colspan="4" class="mut">Nu există ieșiri la data aleasă.</td></tr>';return;}
      L.forEach(n=>{const r=all.filter(s=>s.client===n),k=r.filter(s=>c.has(String(s.id))).length,tr=document.createElement('tr');tr.className='clk';tr.innerHTML='<td></td><td class="r"></td><td class="r"></td><td></td>';const q=tr.children;
        q[0].textContent=n;q[1].textContent=r.length;q[2].textContent=(+r.reduce((a,s)=>a+ +s.kg,0).toFixed(2));
        q[3].innerHTML='<span class="tag'+(k===r.length?' ok':'')+'">'+k+' / '+r.length+'</span>';tr.onclick=()=>detaliu(n);t.tBodies[0].append(tr);});};
    $('f').oninput=draw;draw();}
  function detaliu(n){const r=ofDay().filter(s=>s.client===n),c=cop();
    $('w').innerHTML='<div class="glass pnl mt"><div class="bar"><b class="gr" id="cn"></b><button class="btn s" id="bk">← Înapoi</button></div><div class="sc mt"><table class="tb" id="t"></table></div><p class="mut" id="tot"></p></div>';
    $('cn').textContent=n;$('bk').onclick=lista;const t=$('t');t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Produs</th><th class="r">Kg</th><th>Cod de bare</th><th></th></tr></thead><tbody></tbody>';
    r.forEach((s,i)=>{const p=P.find(x=>+x.cod===+s.produs)||{},tr=document.createElement('tr'),code=String(s.cod_bara),b=document.createElement('button');
      b.className='btn s p'+(c.has(String(s.id))?' cpd':'');b.textContent=c.has(String(s.id))?'Copiat':'Copiază';
      b.onclick=async()=>{if(await copiaza(code)){c.add(String(s.id));salv(c);b.classList.add('cpd');b.textContent='Copiat';}else alert('Copierea nu a reușit. Selectați manual codul.');};
      tr.innerHTML='<td class="n"></td><td></td><td></td><td class="r"></td><td></td><td></td>';const q=tr.children;q[0].textContent=i+1;q[1].textContent=s.produs;q[2].textContent=p.denumire||'';q[3].textContent=+(+s.kg).toFixed(2);q[4].textContent=code;q[5].append(b);t.tBodies[0].append(tr);});
    $('tot').textContent=r.length+' cutii · '+(+r.reduce((a,s)=>a+ +s.kg,0).toFixed(2))+' kg';}
  $('d').onchange=()=>{render.d=$('d').value;lista();};
  $('rl').onclick=()=>{render.d=$('d').value;render(el,u,_s);};
  lista();}
