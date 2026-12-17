import{list,save,del}from'../../js/api.js';
import{nd}from'../../js/utile.js';
import{pretEfectiv,calcZi,recDin,agg,repara}from'../../js/transari_calc.js';
import{iso,add,luniN,nSapt,isoWeek,zm}from'../../js/saptamani.js';
const LUNI=['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie','Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie'],ZS=['Dum','Lun','Mar','Mie','Joi','Vin','Sâm'];
const r1=v=>+(+v).toFixed(1),r2=v=>+(+v).toFixed(2),pad=n=>String(n).padStart(2,'0');
export async function render(el){
  let CT,CU,PR,TR;try{[CT,CU,PR,TR]=(await Promise.all(['TransariCategorii','TransariTaieturi','TransariPreturi','Transari'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Rapoarte tranșare</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Rapoarte tranșare</h2><div class="glass pnl"><div class="bar"><label>Perioadă<select id="tp"><option value="s">Săptămânal (luni–duminică)</option><option value="l">Lunar (1–ultima zi)</option></select></label><label>An<select id="y"></select></label><label class="gr">Săptămâna / Luna<select id="p"></select></label><button class="btn s" id="pv">◀</button><button class="btn s" id="nx">▶</button><label>Categorie<select id="ct"></select></label><label class="chk"><span>Ascunde rândurile goale</span><input type="checkbox" id="hz" checked></label><button class="btn" id="rl">↻</button></div></div><div id="rz"></div>';
  try{await repara(TR,save,del,iso(new Date()));}catch(e){}
  const $=i=>el.querySelector('#'+i),now=new Date(),cur=isoWeek(iso(now));let Y=cur.y,P=cur.n,tipp='s';
  const cats=()=>CT.slice().sort((a,b)=>+a.ordine-+b.ordine||+a.id-+b.id);
  $('ct').innerHTML='<option value="">Toate categoriile</option>'+cats().map(c=>'<option value="'+c.id+'">'+c.denumire+'</option>').join('');
  function opts(){const y0=now.getFullYear();$('y').innerHTML=[y0-2,y0-1,y0,y0+1].map(y=>'<option>'+y+'</option>').join('');if(![...$('y').options].some(o=>+o.value===Y))$('y').append(new Option(Y,Y));$('y').value=Y;
    let h='';if(tipp==='s'){for(let n=1;n<=nSapt(Y);n++){const m=luniN(Y,n);h+='<option value="'+n+'">S'+n+' · '+zm(m)+' – '+zm(add(m,6))+'</option>';}if(P>nSapt(Y))P=nSapt(Y);}
    else{LUNI.forEach((l,i)=>h+='<option value="'+(i+1)+'">'+l+'</option>');if(P>12)P=12;}$('p').innerHTML=h;$('p').value=P;}
  const range=()=>{if(tipp==='s'){const m=luniN(Y,P);return{a:m,b:add(m,6),txt:'Săptămâna '+P+' · '+m+' → '+add(m,6)};}const n=new Date(Y,P,0).getDate();return{a:Y+'-'+pad(P)+'-01',b:Y+'-'+pad(P)+'-'+pad(n),txt:LUNI[P-1]+' '+Y};};
  function draw(){const{a,b,txt}=range(),days=[];for(let d=a;d<=b;d=add(d,1))days.push(d);const out=$('rz');out.innerHTML='';
    const cs=cats().filter(c=>!$('ct').value||String(c.id)===$('ct').value);if(!cs.length){out.innerHTML='<div class="glass pnl mt"><span class="mut">Nicio categorie.</span></div>';return;}
    cs.forEach(c=>{const cat=String(c.id),cuts=CU.filter(x=>String(x.categorie)===cat).sort((x,y)=>+x.ordine-+y.ordine||+x.id-+y.id);
      const D=days.map(d=>({d,c:calcZi(cuts,recDin(TR.find(r=>String(r.id)===cat+'|'+d)),id=>pretEfectiv(PR,cat,id,d))})),A=agg(D.map(x=>x.c),cuts);
      const p1=document.createElement('div');p1.className='glass pnl mt';p1.dataset.mid='r'+cat;p1.innerHTML='<div class="hd"><b></b><span class="mut"></span></div><p class="mut" id="sm"></p><div class="sc"><table class="tb"></table></div>';
      p1.querySelector('b').textContent=c.denumire;p1.querySelector('.mut').textContent=txt;
      p1.querySelector('#sm').textContent='Zile cu tranșare: '+A.zile+' · Animale: '+A.animale+' · Kg intrat: '+r1(A.kg)+' · Cost animal: '+r2(A.cost)+' lei · Randament: '+(A.kg?r1(A.oc/A.kg*100):0)+'% · Fire: '+r1(A.fire)+' kg ('+(A.kg?r1(A.fire/A.kg*100):0)+'%)';
      const t=p1.querySelector('table');t.innerHTML='<thead><tr><th>Tăietură</th><th class="r">Kg</th><th class="r">% din kg intrat</th><th class="r">Valoare (lei)</th><th class="r">Preț (lei/kg)</th><th>Tip preț</th></tr></thead><tbody></tbody>';
      const row=(cells,cls)=>{const tr=document.createElement('tr');if(cls)tr.className=cls;tr.innerHTML=cells.map((x,i)=>'<td'+(i?' class="r"':'')+'></td>').join('');cells.forEach((x,i)=>tr.children[i].textContent=x);t.tBodies[0].append(tr);};
      cuts.forEach(x=>{const k=A.k[x.id]||0;if($('hz').checked&&!k)return;const ak=D.reduce((a,y)=>a+(y.c.auto[x.id]?(y.c.k[x.id]||0):0),0);row([x.denumire,r2(k),A.kg?r1(k/A.kg*100):'',A.val[x.id]?r2(A.val[x.id]):'',k&&A.val[x.id]?r2(A.val[x.id]/k):'',k?(ak>=k?'calculat':ak>0?'mixt':'introdus'):'']);});
      row(['Fire',r2(A.fire),A.kg?r1(A.fire/A.kg*100):'','','',''],'tt');row(['Preț calculat automat (media)','','','',A.ak?r2(A.av/A.ak):'',''],'tt');row(['TOTAL tăiat',r2(A.oc),A.kg?r1(A.oc/A.kg*100):'',r2(A.tv),''],'tt');row(['Kg intrat',r2(A.kg),A.kg?100:'',r2(A.cost),A.kg?r2(A.cost/A.kg):''],'tt');
      out.append(p1);
      const p2=document.createElement('div');p2.className='glass pnl mt';p2.dataset.mid='z'+cat;p2.innerHTML='<div class="hd"><b></b><span class="mut">pe zile</span></div><div class="sc"><table class="tb"></table></div>';p2.querySelector('b').textContent=c.denumire+' — pe zile';
      const t2=p2.querySelector('table');t2.innerHTML='<thead><tr><th>Data</th><th>Zi</th><th class="r">Animale</th><th class="r">Kg intrat</th><th class="r">Preț animal</th><th class="r">Kg tăiat</th><th class="r">Fire %</th><th class="r">Preț auto (lei/kg)</th></tr></thead><tbody></tbody>';
      D.filter(x=>x.c.kg||x.c.oc||x.c.animale).forEach(({d,c:z})=>{const tr=document.createElement('tr');tr.innerHTML='<td></td><td></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td><td class="r"></td>';const q=tr.children;
        q[0].textContent=d;q[1].textContent=ZS[new Date(d+'T12:00:00').getDay()];q[2].textContent=z.animale||'';q[3].textContent=z.kg?r2(z.kg):'';q[4].textContent=z.pa?r2(z.pa):'';q[5].textContent=z.oc?r2(z.oc):'';q[6].textContent=z.kg?r1(z.fire/z.kg*100):'';q[7].textContent=z.pAuto===null?'':r2(z.pAuto);t2.tBodies[0].append(tr);});
      if(!t2.tBodies[0].rows.length)t2.tBodies[0].innerHTML='<tr><td colspan="8" class="mut">Nicio tranșare în această perioadă.</td></tr>';out.append(p2);});}
  function nav(d){if(tipp==='s'){let n=P+d,y=Y;if(n<1){y--;n=nSapt(y);}else if(n>nSapt(y)){y++;n=1;}Y=y;P=n;}else{let m=P+d,y=Y;if(m<1){m=12;y--;}if(m>12){m=1;y++;}Y=y;P=m;}opts();draw();}
  $('tp').onchange=()=>{tipp=$('tp').value;if(tipp==='l'){P=now.getMonth()+1;Y=now.getFullYear();}else{const c=isoWeek(iso(now));Y=c.y;P=c.n;}opts();draw();};
  $('y').onchange=()=>{Y=+$('y').value;opts();draw();};$('p').onchange=()=>{P=+$('p').value;draw();};$('pv').onclick=()=>nav(-1);$('nx').onclick=()=>nav(1);$('ct').onchange=draw;$('hz').onchange=draw;
  $('rl').onclick=async()=>{try{[CT,CU,PR,TR]=(await Promise.all(['TransariCategorii','TransariTaieturi','TransariPreturi','Transari'].map(list))).map(x=>x.rows);draw();}catch(e){alert(e.message);}};
  opts();draw();}
