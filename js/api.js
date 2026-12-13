// تنها فایلی که به دیتابیس وصل است. برای MySQL فقط همین فایل (و سمت سرور) عوض می‌شود.
export const URL='https://script.google.com/macros/s/AKfycbxrtdMK202aQxBmAy3-XGLGBxxuCt2l_xCe80yTPjFy6U3dzDmsMFnZZYmfu9-kywYD/exec';
let token=localStorage.getItem('t')||'';
export async function call(action,data={}){
  const r=await fetch(URL,{method:'POST',body:JSON.stringify({action,token,...data})});
  const j=await r.json();if(j.error){if(/Autentificare/.test(j.error)&&action!=='login'){clear();location.reload();}throw new Error(j.error);}return j;}
export async function login(u,p){const j=await call('login',{username:u,password:p});
  token=j.token;localStorage.setItem('t',token);localStorage.setItem('u',JSON.stringify(j.user));return j.user;}
export const me=()=>JSON.parse(localStorage.getItem('u')||'null');
export const clear=()=>{token='';localStorage.removeItem('t');localStorage.removeItem('u');};
export const logout=()=>{clear();location.reload();};
export const refresh=async()=>{const j=await call('me');localStorage.setItem('u',JSON.stringify(j.user));return j.user;};
export const list=s=>call('list',{sheet:s});
export const save=(s,row)=>call('save',{sheet:s,row});
export const del=(s,key)=>call('del',{sheet:s,key});
export const saveMany=(s,rows)=>call('saveMany',{sheet:s,rows});
