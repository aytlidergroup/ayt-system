import{incarcaLoc,coords,normCity,linkuri}from'../../js/locatii.js';
import{gaseste}from'../../js/cautare.js';
export async function render(el){
  let D;try{D=await incarcaLoc(true);}catch(e){el.innerHTML='<h2>Listă locații</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — copiați foaia LOCATION în acest Google Sheet, rulați setup() și faceți New version.';return;}
  const S=D.data||[];
  el.innerHTML='<h2>Listă locații</h2><div class="glass pnl"><div class="bar"><label class="gr">Căutare<input id="f" placeholder="nume, oraș…"></label><label>Oraș<select id="c"></select></label><label class="chk"><span>Doar fără locație</span><input type="checkbox" id="nl"></label><span class="mut" id="n"></span><button class="btn" id="rl">↻</button></div><div class="sc mt"><table class="tb" id="t"></table></div></div>';
  const $=i=>el.querySelector('#'+i);
  const cities=[...new Set(S.map(s=>(s.region||'').trim()))].sort((a,b)=>a.localeCompare(b,'ro'));$('c').innerHTML='<option value="">Toate orașele</option>'+cities.map(c=>'<option value="'+c.replace(/"/g,'&quot;')+'">'+(c||'(fără oraș)')+'</option>').join('');
  function draw(){const L=gaseste(S.filter(s=>(!$('c').value||(s.region||'').trim()===$('c').value)&&(!$('nl').checked||!coords(s))),$('f').value,s=>[s.name,s.region,s.address].join(' '));$('n').textContent=L.length+' / '+S.length+' magazine';
    const t=$('t');t.innerHTML='<thead><tr><th class="n">#</th><th>Nr.</th><th>Nume</th><th>Oraș</th><th class="r">Latitudine</th><th class="r">Longitudine</th><th>Detalii</th><th>Poză</th><th>Hartă</th></tr></thead><tbody></tbody>';
    L.forEach((s,i)=>{const c=coords(s),tr=document.createElement('tr');tr.innerHTML='<td class="n"></td><td></td><td></td><td></td><td class="r"></td><td class="r"></td><td></td><td></td><td></td>';const q=tr.children;
      q[0].textContent=i+1;q[1].textContent=s.number??'';q[2].textContent=s.name||'';q[3].textContent=s.region||'';q[4].textContent=c?c[0]:'';q[5].textContent=c?c[1]:'';q[6].textContent=s.detali||'';q[7].textContent=s.photo?'da':'';
      if(c){const a=document.createElement('a');a.href=linkuri(c).google;a.target='_blank';a.rel='noopener';a.textContent='Deschide';q[8].append(a);}else q[8].textContent='fără locație';t.tBodies[0].append(tr);});}
  $('f').oninput=draw;$('c').onchange=draw;$('nl').onchange=draw;$('rl').onclick=()=>render(el);draw();}
