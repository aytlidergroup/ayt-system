// Prețul unui semiprocesat = cost amestec / cantitatea amestecului (raportat la 1 kg), calculat din rețeta lui (ReteteSemi)
const num=v=>+v||0;
export function pretSemi(cod,M,RS){const l=RS.filter(r=>+r.semi===+cod),s=l.reduce((a,r)=>a+num(r.procent),0);if(!s)return 0;
  const C=l.reduce((a,r)=>a+num(r.procent)/100*num((M.find(x=>+x.cod===+r.materie)||{}).pret_kg),0);return Math.round(C/(s/100)*1e4)/1e4;}
export async function recalcSemi(M,RS,saveMany){const ch=[];
  M.filter(m=>String(m.categorie)==='Semiprocesat').forEach(m=>{const p=pretSemi(m.cod,M,RS);if(Math.abs(p-num(m.pret_kg))>1e-6){m.pret_kg=p;ch.push(m);}});
  if(ch.length)await saveMany('MateriiPrime',ch);return ch;}
