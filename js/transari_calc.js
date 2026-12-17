// Calcule pentru Tranșare: formule din celule, preț efectiv, preț automat, fire
import{nd}from'./utile.js';
export const expr=t=>{t=String(t??'').trim().replace(/,/g,'.');if(t==='')return null;if(!/^[0-9+\-*/().\s]+$/.test(t))return NaN;
  try{const v=Function('"use strict";return ('+t+')')();return Number.isFinite(v)?Math.round(v*1000)/1000:NaN;}catch(e){return NaN;}};
export const arePlus=t=>/[+\-*/()]/.test(String(t).trim().replace(/^-/,''));
// preț valabil la o dată: ultimul rând cu de_la <= zi; null = gol => calculat automat
export function pretEfectiv(PR,cat,cut,day){let b=null;PR.forEach(r=>{if(String(r.categorie)!==String(cat)||String(r.taietura)!==String(cut))return;const d=nd(r.de_la);if(d<=day&&(!b||d>=b.d))b={d,p:r.pret};});
  return b&&b.p!==''&&b.p!=null?+b.p:null;}
export function recDin(r){let t={},f={};if(r){try{t=JSON.parse(r.taieturi||'{}');}catch(e){}try{f=JSON.parse(r.formule||'{}');}catch(e){}}
  const n=v=>v===''||v==null?'':+v;return{animale:r?n(r.animale):'',kg:r?n(r.kg):'',pa:r?n(r.pret_animal):'',t,f};}
// rezultatul unei zile. priceOf(cutId) => preț sau null (automat)
export function calcZi(cuts,rec,priceOf){const kg=+rec.kg||0,pa=+rec.pa||0,cost=kg*pa;let oc=0,vf=0,ka=0;const pr={},k={};
  cuts.forEach(c=>{const x=+(rec.t||{})[c.id]||0;k[c.id]=x;oc+=x;const p=priceOf(c.id);pr[c.id]=p;if(p===null)ka+=x;else vf+=x*p;});
  const pAuto=pa>0&&kg>0&&ka>0?(cost-vf)/ka:null,val={},auto={};let tv=0,av=0;
  cuts.forEach(c=>{const isAuto=pr[c.id]===null,p=isAuto?pAuto:pr[c.id];auto[c.id]=isAuto;pr[c.id]=p;val[c.id]=p===null?0:k[c.id]*p;tv+=val[c.id];if(isAuto)av+=val[c.id];});
  return{kg,pa,cost,k,oc,fire:kg-oc,pAuto,pr,val,auto,tv,av,ak:ka,animale:+rec.animale||0};}
export function agg(days,cuts){const A={zile:0,animale:0,kg:0,cost:0,oc:0,fire:0,tv:0,av:0,ak:0,k:{},val:{}};cuts.forEach(c=>{A.k[c.id]=0;A.val[c.id]=0;});
  days.forEach(d=>{if(!d.kg&&!d.oc&&!d.animale)return;A.zile++;['animale','kg','cost','oc','fire','tv','av','ak'].forEach(x=>A[x]+=d[x]);cuts.forEach(c=>{A.k[c.id]+=d.k[c.id]||0;A.val[c.id]+=d.val[c.id]||0;});});return A;}
// Reparare: înregistrări vechi salvate cu id „cat|zi” (ex. 1|15) -> „cat|AAAA-LL-ZZ” (în luna curentă)
export async function repara(TR,save,del,azi){const bad=TR.filter(r=>/^\d+\|\d{1,2}$/.test(String(r.id)));let n=0;
  for(const r of bad){const[c,d]=String(r.id).split('|'),dd=azi.slice(0,8)+String(d).padStart(2,'0'),id=c+'|'+dd,ex=TR.find(x=>String(x.id)===id);
    try{if(!ex){const row={...r,id,data:dd};await save('Transari',row);TR.push(row);n++;}await del('Transari',r.id);TR.splice(TR.indexOf(r),1);}catch(e){}}
  return n;}
