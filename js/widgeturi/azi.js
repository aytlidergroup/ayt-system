import{nd,today}from'../utile.js';
export const titlu='Astăzi';
export async function render(el,{load}){
  const[SC,O]=await Promise.all([load('Scanari'),load('Comenzi')]),d=today();
  const i=SC.filter(s=>s.tip==='intrare'&&nd(s.data)===d),o=SC.filter(s=>s.tip==='iesire'&&nd(s.data)===d),c=O.filter(x=>nd(x.data)===d&&+x.cantitate>0);
  const kg=a=>+a.reduce((s,x)=>s+ +x.kg,0).toFixed(1);
  const R=[['Intrări (cutii)',i.length+' · '+kg(i)+' kg'],['Ieșiri (cutii)',o.length+' · '+kg(o)+' kg'],['Comenzi azi',new Set(c.map(x=>x.client)).size+' clienți · '+c.length+' linii']];
  el.innerHTML='<table class="tb"><tbody>'+R.map(r=>'<tr><td>'+r[0]+'</td><td class="r"><b>'+r[1]+'</b></td></tr>').join('')+'</tbody></table>';}
