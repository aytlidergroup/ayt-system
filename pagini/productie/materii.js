import{list,save}from'../../js/api.js';
import{nrm}from'../../js/cautare.js';
export async function render(el){
  let M,R;try{[M,R]=(await Promise.all(['MateriiPrime','Retete'].map(list))).map(x=>x.rows);}catch(e){el.innerHTML='<h2>Materii prime</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message;return;}
  el.innerHTML='<h2>Materii prime</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="f" placeholder="cod sau nume…"></label><button class="btn p" id="nw">+ Materie primă nouă</button><span class="mut" id="n"></span></div><p class="mut">Materiile prime nu se pot șterge (sunt folosite în rețete). Puteți adăuga, redenumi și schimba prețul de achiziție.</p><div class="sc mt"><table class="tb ed" id="t"></table></div></div>';
  const $=i=>el.querySelector('#'+i),t=$('t');
  t.innerHTML='<thead><tr><th class="n">#</th><th>Cod</th><th>Denumire</th><th>Preț / kg (lei)</th><th class="r">În rețete</th></tr></thead><tbody></tbody>';const body=t.tBodies[0];
  const used=c=>new Set(R.filter(r=>+r.materie===+c).map(r=>r.produs)).size;
  const num=()=>{const q=nrm($('f').value).trim();let n=0;[...body.rows].forEach(tr=>{const v=[...tr.querySelectorAll('input')].map(i=>i.value).join(' '),hit=!q||nrm(v).includes(q);tr.hidden=!hit;if(hit){n++;tr.firstChild.textContent=n;}});$('n').textContent=n+' materii prime';};
  const row=(m,isNew)=>{const tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td><input style="width:90px"></td><td><input style="min-width:260px"></td><td><input type="number" step="any" min="0" style="width:110px"></td><td class="r"></td>';
    const[a,b,c]=[...tr.querySelectorAll('input')];a.value=m.cod??'';b.value=m.denumire??'';c.value=m.pret_kg??'';tr.children[4].textContent=isNew?0:used(m.cod);let saved=!isNew;if(!isNew)a.readOnly=true;
    const flash=k=>{tr.classList.add(k);setTimeout(()=>tr.classList.remove(k),700);};
    [a,b,c].forEach(i=>i.onchange=async()=>{const cod=String(a.value).trim();if(!cod||!String(b.value).trim())return;
      if(!saved&&M.some(x=>String(x.cod)===cod)){alert('Codul '+cod+' există deja.');flash('bad');return;}
      const o=saved?M.find(x=>String(x.cod)===cod):{};Object.assign(o,{cod,denumire:b.value.trim(),pret_kg:c.value});
      try{await save('MateriiPrime',o);if(!saved){M.push(o);saved=true;a.readOnly=true;}flash('ok');}catch(e){flash('bad');alert(e.message);}});
    return{tr,a,b};};
  M.slice().sort((x,y)=>String(x.cod).localeCompare(String(y.cod),undefined,{numeric:true})).forEach(m=>body.append(row(m,false).tr));num();$('f').oninput=num;
  $('nw').onclick=()=>{$('f').value='';num();const mx=M.reduce((a,x)=>Math.max(a,+x.cod||0),0),n=row({cod:mx+1},true);body.prepend(n.tr);num();n.b.focus();};}
