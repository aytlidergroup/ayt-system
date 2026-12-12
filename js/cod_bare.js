// 28: 5 cifre produs + 4 cifre kg + 1 zecimală | 38: 5 cifre produs + 2 cifre kg + 3 cifre grame | ultima cifră se ignoră
export function parse(c){c=String(c).trim();if(!/^\d{13}$/.test(c))return null;
  const p=c.slice(0,2),w=c.slice(7,12);let kg;
  if(p==='28')kg=+w.slice(0,4)+(+w[4])/10;else if(p==='38')kg=+w.slice(0,2)+(+w.slice(2))/1000;else return null;
  return{code:c,product:c.slice(2,7),kg:Math.round(kg*1000)/1000};}
// dimensiunea nominală a dönerului după greutate (tabelul DimensiuniDoner)
export const sizeOf=(kg,sizes)=>(sizes.find(s=>kg>=+s.min&&kg<=+s.max)||{}).dimensiune??null;
