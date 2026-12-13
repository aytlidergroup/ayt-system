// Semiprocesatele pot conține alte semiprocesate (pe mai multe niveluri). Preț/kg = cost amestec / cantitatea amestecului.
const num=v=>+v||0,esteSemi=m=>String(m.categorie)==='Semiprocesat';
export function pretSemi(cod,M,RS,seen=new Set()){if(seen.has(+cod))return 0;const sv=new Set(seen).add(+cod);
  const l=RS.filter(r=>+r.semi===+cod),s=l.reduce((a,r)=>a+num(r.procent),0);if(!s)return 0;
  const C=l.reduce((a,r)=>{const m=M.find(x=>+x.cod===+r.materie)||{},p=esteSemi(m)?pretSemi(m.cod,M,RS,sv):num(m.pret_kg);return a+num(r.procent)/100*p;},0);
  return Math.round(C/(s/100)*1e4)/1e4;}
// true dacă semiprocesatul x folosește (direct sau indirect) y — pentru a evita bucle
export function depinde(x,y,RS,seen=new Set()){if(+x===+y)return true;if(seen.has(+x))return false;seen.add(+x);return RS.filter(r=>+r.semi===+x).some(r=>depinde(r.materie,y,RS,seen));}
export async function recalcSemi(M,RS,saveMany){const ch=[];
  M.filter(esteSemi).forEach(m=>{const p=pretSemi(m.cod,M,RS);if(Math.abs(p-num(m.pret_kg))>1e-6){m.pret_kg=p;ch.push(m);}});
  if(ch.length)await saveMany('MateriiPrime',ch);return ch;}
