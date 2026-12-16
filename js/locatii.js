// Funcții comune pentru locații (hartă, curse): foaia LOCATION din acest Google Sheet
import{call}from'./api.js';
export const normName=v=>String(v||'').replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
export const normCity=s=>normName(s).replace(/[şș]/g,'s').replace(/[ţț]/g,'t').replace(/[ăâ]/g,'a').replace(/[îí]/g,'i');
export const peste=(u,s)=>u.rol==='admin'||String(u.scriere)==='*'||String(u.scriere).split(',').map(x=>x.trim()).includes(s);
let cache=null;export async function incarcaLoc(f){if(cache&&!f)return cache;cache=await call('locGetAll',{});return cache;}
export async function fotoLoc(row){const r=await call('locPhoto',{row});return r.photo||'';}
const pc=(v,t)=>{const n=parseFloat(String(v??'').trim().replace(',','.').replace(/\s+/g,''));if(isNaN(n))return null;if(t==='lat'&&Math.abs(n)>90)return null;if(t==='lng'&&Math.abs(n)>180)return null;return n;};
export function coords(s){let a=pc(s.lat,'lat'),b=pc(s.lng,'lng');if(a!==null&&b!==null&&Math.abs(a)>90&&Math.abs(b)<=90)[a,b]=[b,a];return a===null||b===null?null:[a,b];}
export const linkuri=c=>({google:'https://www.google.com/maps/dir/?api=1&destination='+c[0]+','+c[1]+'&travelmode=driving',waze:'https://waze.com/ul?ll='+c[0]+','+c[1]+'&navigate=yes',apple:'https://maps.apple.com/?daddr='+c[0]+','+c[1]+'&dirflg=d'});
export function modal(html,cls){const o=document.createElement('div');o.className='mdl '+(cls||'');o.innerHTML=html;o.addEventListener('click',e=>{if(e.target===o)o.remove();});document.body.append(o);return o;}
export function modalNav(titlu,c){const l=linkuri(c),ios=/iPad|iPhone|iPod/.test(navigator.userAgent);
  const o=modal('<div class="dlg"><h3></h3><a class="nv" target="_blank" rel="noopener" href="'+l.google+'">🗺️ Google Maps</a><a class="nv" target="_blank" rel="noopener" href="'+l.waze+'">🚗 Waze</a>'+(ios?'<a class="nv" target="_blank" rel="noopener" href="'+l.apple+'">🍎 Apple Maps</a>':'')+'<button class="btn" style="width:100%" id="cl">Închide</button></div>');
  o.querySelector('h3').textContent=titlu||'Navighează';o.querySelector('#cl').onclick=()=>o.remove();}
export function viewerPoza(src){const o=modal('<img alt="Poză">','foto');o.querySelector('img').src=src;}
let lp=null;export function leaflet(){if(window.L)return Promise.resolve(window.L);if(lp)return lp;
  lp=new Promise((ok,err)=>{const c=document.createElement('link');c.rel='stylesheet';c.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';document.head.append(c);
    const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';s.onload=()=>ok(window.L);s.onerror=()=>{lp=null;err(new Error('Harta (Leaflet) nu s-a putut încărca.'));};document.head.append(s);});return lp;}
export function comprima(file,maxW=720,q=.68){return new Promise((ok,err)=>{const r=new FileReader();r.onerror=err;r.onload=()=>{const i=new Image();i.onerror=err;i.onload=()=>{let w=i.width,h=i.height;if(w>maxW){h=Math.round(h*maxW/w);w=maxW;}
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(i,0,0,w,h);let d=c.toDataURL('image/jpeg',q);if(d.length>46000)d=c.toDataURL('image/jpeg',.45);ok(d);};i.src=r.result;};r.readAsDataURL(file);});}
// coordonate din link Google/Waze/Apple sau text „lat,lng”
const PAT=[/@(-?\d+\.?\d*),(-?\d+\.?\d*)/,/[?&]q=(-?\d+\.?\d*),(-?\d+\.?\d*)/,/[?&]ll=(-?\d+\.?\d*),(-?\d+\.?\d*)/,/[?&]center=(-?\d+\.?\d*),(-?\d+\.?\d*)/,/!3d(-?\d+\.?\d*)!4d(-?\d+\.?\d*)/,/ll\.(-?\d+\.?\d*)(?:,|%2C)(-?\d+\.?\d*)/i,/\/place\/(-?\d+\.?\d*),(-?\d+\.?\d*)/,/^(-?\d+\.?\d*)\s*[,;]\s*(-?\d+\.?\d*)$/];
const mc=t=>{for(const p of PAT){const m=t.match(p);if(m){const a=parseFloat(m[1]),b=parseFloat(m[2]);if(!isNaN(a)&&!isNaN(b)&&Math.abs(a)<=90&&Math.abs(b)<=180)return{lat:a,lng:b};}}return null;};
const gh=h=>{const B='0123456789bcdefghjkmnpqrstuvwxyz';let la=[-90,90],lo=[-180,180],ev=true;for(const ch of h.toLowerCase()){const x=B.indexOf(ch);if(x<0)return null;for(let b=4;b>=0;b--){const r=ev?lo:la,m=(r[0]+r[1])/2;if((x>>b)&1)r[0]=m;else r[1]=m;ev=!ev;}}return{lat:(la[0]+la[1])/2,lng:(lo[0]+lo[1])/2};};
export async function coordDinLink(url){url=(url||'').trim();if(!url)return null;const w=url.match(/waze\.com\/ul\/h([0-9b-hjkmnp-z]+)/i);if(w){const g=gh(w[1]);if(g)return g;}
  const d=mc(url);if(d)return d;if(/goo\.gl|maps\.app\.goo\.gl|waze\.com\/ul|apple\.co|maps\.apple\.com/i.test(url)){try{const r=await fetch('https://r.jina.ai/'+url);return mc(await r.text().catch(()=>''));}catch(e){}}return null;}
