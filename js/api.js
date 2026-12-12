// تنها فایلی که به دیتابیس وصل است. برای MySQL فقط همین فایل (و سمت سرور) عوض می‌شود.
export const URL='https://script.google.com/macros/s/AKfycby6uSOUmRhAqcj4S9iXXeEsmmHivGUeWpUya7AriEBy6AjOkkjOlo5dX0xocd7tVV2W/exec';
let token=sessionStorage.getItem('t')||'';
export async function call(action,data={}){
  const r=await fetch(URL,{method:'POST',body:JSON.stringify({action,token,...data})});
  const j=await r.json();if(j.error)throw new Error(j.error);return j;}
export async function login(u,p){const j=await call('login',{username:u,password:p});
  token=j.token;sessionStorage.setItem('t',token);sessionStorage.setItem('u',JSON.stringify(j.user));return j.user;}
export const me=()=>JSON.parse(sessionStorage.getItem('u')||'null');
export const logout=()=>{sessionStorage.clear();location.reload();};
export const list=s=>call('list',{sheet:s});
export const save=(s,row)=>call('save',{sheet:s,row});
export const del=(s,key)=>call('del',{sheet:s,key});
export const saveMany=(s,rows)=>call('saveMany',{sheet:s,rows});
