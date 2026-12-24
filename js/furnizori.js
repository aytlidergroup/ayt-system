// Comenzi către furnizori + potrivirea cu facturile primite (FacturiIntrate / FacturiLinii)
import{nd}from'./utile.js';
import{normName}from'./locatii.js';
export const ZILE=['luni','marti','miercuri','joi','vineri','sambata','duminica'],ZE=['Lun','Mar','Mie','Joi','Vin','Sâm','Dum'];
export const cifN=s=>String(s||'').toUpperCase().replace(/^RO/,'').replace(/\D/g,'');
// factura h aparține furnizorului „nume” (după CIF, nume sau alias)
export function potrivit(F,nume,h){const nf=normName(h.furnizor),no=normName(nume);
  if(F&&cifN(F.cif)&&cifN(F.cif)===cifN(h.cif_furnizor))return true;
  if(nf&&no&&(nf===no||(no.length>=4&&nf.includes(no))||(nf.length>=4&&no.includes(nf))))return true;
  if(F&&F.alias)return String(F.alias).split(',').some(a=>{const x=normName(a);return x&&(x===nf||(x.length>=4&&nf.includes(x)));});
  return false;}
export const esteKg=um=>/^\s*(kg|kgs|kilo|kilogram|kilograme)\b/i.test(String(um||''));
// facturile din intervalul a..b ale furnizorului și kilogramele primite
export function primit({F,nume,H,L,a,b}){const hs=H.filter(h=>{const d=nd(h.data_factura)||String(h.creat||'').slice(0,10);return d>=a&&d<=b&&potrivit(F,nume,h);}),ids=new Set(hs.map(h=>String(h.id))),ls=L.filter(l=>ids.has(String(l.factura)));
  return{hs,ls,kg:ls.filter(l=>esteKg(l.um)).reduce((s,l)=>s+(+l.cant||0),0),alte:ls.filter(l=>!esteKg(l.um)).length};}
// kg primite pentru un produs (potrivire după nume) din liniile ls
export function kgProdus(ls,produs){const p=normName(produs);if(!p)return null;const m=ls.filter(l=>{const n=normName(l.produs);return n&&(n.includes(p)||(n.length>=4&&p.includes(n)));});return m.length?m.filter(l=>esteKg(l.um)).reduce((s,l)=>s+(+l.cant||0),0):null;}
// ===== unități: kg sau buc (comandă în bucăți, factura poate fi în kg → conversie cu kg/buc) =====
export const esteBuc=um=>/^\s*(buc|bucata|bucati|pcs|pc|piece|pieces|cut|cutie|cutii|set|pac|pachet|pachete)\b/i.test(String(um||''));
const lin=(ls,produs)=>{const p=normName(produs);return p?ls.filter(l=>{const n=normName(l.produs);return n&&(n.includes(p)||(n.length>=4&&p.includes(n)));}):[];};
export function primitLinie(ls,produs,um,kgBuc){const m=lin(ls,produs);if(!m.length)return{v:null,nota:'',lines:[]};
  const kg=m.filter(l=>esteKg(l.um)).reduce((s,l)=>s+(+l.cant||0),0),buc=m.filter(l=>esteBuc(l.um)).reduce((s,l)=>s+(+l.cant||0),0),alt=m.filter(l=>!esteKg(l.um)&&!esteBuc(l.um)).length;let v,nota='';
  if(um==='buc'){const kb=+kgBuc||0;v=buc+(kb>0?kg/kb:0);if(kg&&!kb)nota=+kg.toFixed(2)+' kg pe factură (completați kg/buc pentru conversie)';}
  else{v=kg;if(buc)nota=+buc.toFixed(2)+' buc pe factură';}
  if(alt)nota+=(nota?'; ':'')+alt+' linii în altă unitate';return{v,nota,lines:m};}
const tz=r=>ZILE.reduce((s,z)=>s+(+r[z]||0),0);
// rezumat pentru un furnizor într-o săptămână: pe produse + totaluri pe unitate
export function sinteza({F,nume,H,L,a,b,rows}){const pr=primit({F,nume,H,L,a,b}),out=rows.map(r=>{const ord=tz(r),um=r.um==='buc'?'buc':'kg',x=primitLinie(pr.ls,r.produs,um,r.kg_buc),v=x.v==null?0:x.v;return{r,ord,um,v,potrivit:x.v!=null,nota:x.nota,ram:Math.max(0,ord-v),lines:x.lines};});
  const used=new Set();out.forEach(o=>o.lines.forEach(l=>used.add(l)));const sum=(f,um)=>+out.filter(o=>o.um===um).reduce((s,o)=>s+f(o),0).toFixed(2);
  return{...pr,produse:out,nepot:pr.ls.filter(l=>!used.has(l)),ordKg:sum(o=>o.ord,'kg'),ordBuc:sum(o=>o.ord,'buc'),primKg:sum(o=>o.v,'kg'),primBuc:sum(o=>o.v,'buc'),ramKg:sum(o=>o.ram,'kg'),ramBuc:sum(o=>o.ram,'buc')};}
export const txtUm=(kg,buc)=>[kg?kg+' kg':'',buc?buc+' buc':''].filter(Boolean).join(' + ')||'0';
