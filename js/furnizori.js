// Comenzi către furnizori și ce s-a primit efectiv (recepții confirmate + intrări de animale înregistrate final). Totul pe ID.
import{nd}from'./utile.js';
import{normName}from'./locatii.js';
export const ZILE=['luni','marti','miercuri','joi','vineri','sambata','duminica'],ZE=['Lun','Mar','Mie','Joi','Vin','Sâm','Dum'];
export const cifN=s=>String(s||'').toUpperCase().replace(/^RO/,'').replace(/\D/g,'');
export const esteCarcas=v=>v===true||/^(true|da|1|x|yes)$/i.test(String(v??'').trim());
export const eAnimal=a=>!!a&&a.mod_receptie&&a.mod_receptie!=='STANDARD';
export const litera=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;};
export const indLitera=s=>String(s||'').toUpperCase().replace(/[^A-Z]/g,'').split('').reduce((a,c)=>a*26+(c.charCodeAt(0)-64),0)-1;
export const PARTI=['p1','p2','p3','p4'];
export const nrParti=l=>PARTI.filter(k=>+l[k]>0).length;           // câte din cele 4 bucăți au greutate
export const kgAnimal=l=>PARTI.reduce((s,k)=>s+(+l[k]||0),0);
export const nrAnimale=l=>l.tip==='animal'?nrParti(l)/4:l.tip==='bucati'?(+l.nr||0):0;   // 4 părți = 1 animal; 2 = 0,5; 1 = 0,25
const tz=r=>ZILE.reduce((s,z)=>s+(+r[z]||0),0);
export const txtUm=(kg,buc)=>[kg?kg+' kg':'',buc?buc+' buc':''].filter(Boolean).join(' + ')||'0';
// factura h aparține furnizorului F (după CIF, nume sau alias) — folosit doar pentru facturile încă nepreluate
export function potrivit(F,h){const nf=normName(h.furnizor);if(!F)return false;
  if(cifN(F.cif)&&cifN(F.cif)===cifN(h.cif_furnizor))return true;const no=normName(F.nume);
  if(nf&&no&&(nf===no||(no.length>=4&&nf.includes(no))||(nf.length>=4&&no.includes(nf))))return true;
  return F.alias?String(F.alias).split(',').some(a=>{const x=normName(a);return x&&(x===nf||(x.length>=4&&nf.includes(x)));}):false;}
// cât s-a primit de la furnizorul fid între a și b: { articol_id: { kg, buc } } + lista documentelor
export function primit({fid,R,RL,IA,IL,a,b}){
  const map={},et=[],add=(id,kg,buc)=>{const o=map[id]||(map[id]={kg:0,buc:0});o.kg+=kg;o.buc+=buc;};
  const rs=R.filter(r=>String(r.furnizor_id)===String(fid)&&r.stare==='FINAL'&&nd(r.data_receptie)>=a&&nd(r.data_receptie)<=b),ri=new Set(rs.map(r=>String(r.id)));
  RL.filter(l=>ri.has(String(l.receptie_id))&&String(l.ignorat)!=='DA').forEach(l=>add(String(l.articol_id),+l.cantitate_kg||0,+l.cantitate_buc||0));
  rs.forEach(r=>et.push((nd(r.data_receptie).slice(5).split('-').reverse().join('.'))+' recepție'+(r.nr_factura_ref?' '+r.nr_factura_ref:'')));
  const hs=IA.filter(h=>String(h.furnizor_id)===String(fid)&&String(h.stare)==='final'&&nd(h.data)>=a&&nd(h.data)<=b),hi=new Set(hs.map(h=>String(h.id)));
  IL.filter(l=>hi.has(String(l.intrare))&&l.articol_id).forEach(l=>{if(l.tip==='animal')add(String(l.articol_id),kgAnimal(l),nrParti(l)/4);else if(l.tip==='bucati')add(String(l.articol_id),+l.kg||0,+l.nr||0);else add(String(l.articol_id),+l.kg||0,0);});
  hs.forEach(h=>et.push((nd(h.data).slice(5).split('-').reverse().join('.'))+' animale'));
  return{map,et};}
// sinteză pe linii de comandă: comandat / primit / rămas, în unitatea fiecărei linii
export function sintezaFurnizor({F,R,RL,IA,IL,a,b,rows}){
  const p=primit({fid:F.id,R,RL,IA,IL,a,b}),out=rows.map(r=>{const um=r.um==='buc'?'buc':'kg',ord=tz(r),x=p.map[String(r.articol_id)];let v=0;
    if(x){v=um==='buc'?x.buc:x.kg;if(um==='buc'&&!x.buc&&x.kg&&+r.kg_buc>0)v=x.kg/+r.kg_buc;}
    v=+v.toFixed(2);return{r,ord,um,v,potrivit:!!x,ram:Math.max(0,+(ord-v).toFixed(2))};});
  const sum=(f,um)=>+out.filter(o=>o.um===um).reduce((s,o)=>s+f(o),0).toFixed(2);
  return{et:p.et,produse:out,ordKg:sum(o=>o.ord,'kg'),ordBuc:sum(o=>o.ord,'buc'),primKg:sum(o=>o.v,'kg'),primBuc:sum(o=>o.v,'buc'),ramKg:sum(o=>o.ram,'kg'),ramBuc:sum(o=>o.ram,'buc')};}
