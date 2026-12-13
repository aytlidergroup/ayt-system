// Funcții pentru săptămâni ISO (luni → duminică)
export const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
export const add=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return iso(d);};
export const luni=s=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()-(d.getDay()+6)%7);return iso(d);};
export const luni1=y=>luni(y+'-01-04');
export const luniN=(y,n)=>add(luni1(y),7*(n-1));
export const nSapt=y=>new Date(add(luniN(y,53),3)+'T12:00:00').getFullYear()===y?53:52;
export const isoWeek=s=>{const m=luni(s),y=new Date(add(m,3)+'T12:00:00').getFullYear();return{y,n:Math.round((new Date(m+'T12:00:00')-new Date(luni1(y)+'T12:00:00'))/864e5/7)+1};};
export const zm=s=>s.slice(8,10)+'.'+s.slice(5,7);
