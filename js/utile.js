export const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
// Sheets poate transforma textul YYYY-MM-DD în dată; aici îl readucem la text
export const nd=v=>{v=String(v);if(/^\d{4}-\d\d-\d\d$/.test(v))return v;const t=new Date(v);if(isNaN(t))return v;t.setHours(t.getHours()+12);return t.toISOString().slice(0,10);};
let ac;export function beep(ok){try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.type=ok?'sine':'square';o.frequency.value=ok?880:220;g.gain.value=.2;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+(ok?.08:.5));if(!ok)navigator.vibrate&&navigator.vibrate([300,100,300]);}catch(e){}}
export const uid=i=>Date.now().toString(36)+(i??'')+Math.random().toString(36).slice(2,5);
export const eticheta=p=>String(p.cod??'')+' · '+String(p.denumire??'');
// ===== Unități de comandă: 'cutii' | 'kg' | 'doner <kg>' | 'burger <gramaj> <kg|buc>' =====
export const TOL=1; // toleranță (kg) la livrările în kg (în afară de șaorma)
export function parseUnit(u){u=String(u||'');if(u.startsWith('doner '))return{k:'doner',sz:u.split(' ')[1]};
  if(u.startsWith('burger ')){const a=u.split(' ');return{k:'burger',g:a[1],m:a[2]||'kg'};}return{k:u==='kg'?'kg':'cutii'};}
export const kgBurger=o=>{const x=parseUnit(o.unitate),q=+o.cantitate||0;return x.m==='buc'?q*(+x.g)/1000:q;};
export const unitFor=(p,sz,gr,mode)=>{const t=String(p.tip);return t==='doner'?'doner '+sz:t==='burger'?'burger '+gr+' '+(mode||'buc'):t==='kg'?'kg':'cutii';};
// ordinea produselor: coloana „ordine” (E) din Produse, apoi codul
export const ordP=(a,b)=>(+a.ordine||1e9)-(+b.ordine||1e9)||(+a.cod)-(+b.cod);
