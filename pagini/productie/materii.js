import{list,save,saveMany}from'../../js/api.js';
import{nrm}from'../../js/cautare.js';
import{recalcSemi}from'../../js/costuri.js';
const DEF=['Carne','Condimente','Ambalaje'],SEMI='Semiprocesat';
export async function render(el){
  let M,R,RS;try{[M,R,RS]=(await Promise.all(['MateriiPrime','Retete','ReteteSemi'].map(list))).map(x=>x.rows);}catch(e){el.innerHTML='<h2>Materii prime</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Materii prime</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="f" placeholder="cod sau nume…"></label><label>Categorie<select id="fc"></select></label><button class="btn p" id="nw">+ Materie primă nouă</button><span class="mut" id="n"></span></div><p class="mut">Materiile prime nu se pot șterge (sunt folosite în rețete). Semiprocesatele (categoria „Semiprocesat”) se creează și se calculează în pagina Semiprocesate.</p><div class="sc mt"><table class="tb ed" id="t"></table></div><datalist id="cats"></datalist></div>';
  const $=i=>el.querySelector('#'+i),t=$('t');
  t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Denumire</th><th>Categorie</th><th>Preț / kg (lei)</th><th class="r">În rețete</th></tr></thead><tbody></tbody>';const body=t.tBodies[0];
  const cats=()=>[...new Set([...DEF,...M.map(x=>String(x.categorie||'').trim()).filter(Boolean)])].filter(c=>c!==SEMI).sort();
  const used=c=>new Set(R.filter(r=>+r.materie===+c).map(r=>r.produs)).size;
  function opts(){$('cats').innerHTML=cats().map(c=>'<option value="'+c+'">').join('');const v=$('fc').value,all=[...new Set([...cats(),...M.map(x=>String(x.categorie||'').trim()).filter(Boolean)])].sort();
    $('fc').innerHTML='<option value="">Toate</option>'+all.map(c=>'<option>'+c+'</option>').join('')+'<option value="__none">(fără categorie)</option>';$('fc').value=v;}
  const num=()=>{const q=nrm($('f').value).trim(),fc=$('fc').value;let n=0;[...body.rows].forEach(tr=>{const I=[...tr.querySelectorAll('input')],cat=I[2].value.trim(),
      hit=(!q||nrm(I.map(i=>i.value).join(' ')).includes(q))&&(!fc||(fc==='__none'?!cat:cat===fc));tr.hidden=!hit;if(hit){n++;tr.firstChild.textContent=n;}});$('n').textContent=n+' materii prime';};
  const row=(m,isNew)=>{const tr=document.createElement('tr'),semi=String(m.categorie)===SEMI;tr.innerHTML='<td class="n"></td><td><input style="width:90px"></td><td><input style="min-width:240px"></td><td><input list="cats" style="width:150px"></td><td><input type="number" step="any" min="0" style="width:110px"></td><td class="r"></td>';
    const[a,b,c,d]=[...tr.querySelectorAll('input')];a.value=m.cod??'';b.value=m.denumire??'';c.value=m.categorie??'';d.value=m.pret_kg??'';tr.children[5].textContent=isNew?0:used(m.cod);let saved=!isNew;
    if(!isNew)a.readOnly=true;if(semi){[a,b,c,d].forEach(i=>i.readOnly=true);tr.title='Semiprocesat — se calculează în pagina Semiprocesate';tr.style.opacity='.8';}
    const flash=k=>{tr.classList.add(k);setTimeout(()=>tr.classList.remove(k),700);};
    if(!semi)[a,b,c,d].forEach(i=>i.onchange=async()=>{const cod=String(a.value).trim(),cat=c.value.trim();if(!cod||!String(b.value).trim())return;
      if(cat===SEMI){alert('Categoria „Semiprocesat” este rezervată (se creează din pagina Semiprocesate).');c.value='';return;}
      if(!saved&&M.some(x=>String(x.cod)===cod)){alert('Codul '+cod+' există deja.');flash('bad');return;}
      const o=saved?M.find(x=>String(x.cod)===cod):{};Object.assign(o,{cod,denumire:b.value.trim(),categorie:cat,pret_kg:d.value});
      try{await save('MateriiPrime',o);if(!saved){M.push(o);saved=true;a.readOnly=true;}flash('ok');opts();
        const ch=await recalcSemi(M,RS,saveMany);ch.forEach(s=>{const r=[...body.rows].find(x=>x.querySelector('input').value===String(s.cod));if(r)r.querySelectorAll('input')[3].value=s.pret_kg;});}
      catch(e){flash('bad');alert(e.message);}});
    return{tr,b};};
  M.slice().sort((x,y)=>String(x.cod).localeCompare(String(y.cod),undefined,{numeric:true})).forEach(m=>body.append(row(m,false).tr));opts();num();$('f').oninput=num;$('fc').onchange=num;
  $('nw').onclick=()=>{$('f').value='';$('fc').value='';num();const mx=M.reduce((a,x)=>Math.max(a,+x.cod||0),0),n=row({cod:mx+1},true);body.prepend(n.tr);num();n.b.focus();};}
