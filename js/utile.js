export const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
// Sheets poate transforma textul YYYY-MM-DD în dată; aici îl readucem la text
export const nd=v=>{v=String(v);if(/^\d{4}-\d\d-\d\d$/.test(v))return v;const t=new Date(v);if(isNaN(t))return v;t.setHours(t.getHours()+12);return t.toISOString().slice(0,10);};
let ac;export function beep(ok){try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.type=ok?'sine':'square';o.frequency.value=ok?880:220;g.gain.value=.2;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+(ok?.08:.5));if(!ok)navigator.vibrate&&navigator.vibrate([300,100,300]);}catch(e){}}
export const uid=i=>Date.now().toString(36)+(i??'')+Math.random().toString(36).slice(2,5);
export const eticheta=p=>String(p.cod??'')+' · '+String(p.denumire??'');
