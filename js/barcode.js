// 28: 5 رقم محصول + 4 رقم کیلو + 1 رقم اعشار | 38: 5 رقم محصول + 2 رقم کیلو + 3 رقم گرم | رقم آخر نادیده
export function parse(c){c=String(c).trim();if(!/^\d{13}$/.test(c))return null;
  const p=c.slice(0,2),w=c.slice(7,12);let kg;
  if(p==='28')kg=+w.slice(0,4)+(+w[4])/10;else if(p==='38')kg=+w.slice(0,2)+(+w.slice(2))/1000;else return null;
  return{code:c,product:c.slice(2,7),kg};}
// سایز اسمی دونر از روی وزن؛ sizes ردیف‌های جدول DonerSizes
export const sizeOf=(kg,sizes)=>(sizes.find(s=>kg>=+s.min&&kg<=+s.max)||{}).size??null;
