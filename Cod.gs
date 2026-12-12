// Google Sheet > Extensions > Apps Script. Rulați setup() o dată, apoi Deploy > Web app (Anyone)
const SCHEMA={Produse:['cod','denumire','tip','kg_unitate'],Clienti:['id','denumire','sofer'],ProduseClient:['id','client','produs'],Soferi:['nume'],DimensiuniDoner:['dimensiune','min','max'],Retete:['produs','ingredient','cantitate_unitate'],Utilizatori:['utilizator','parola','rol','pagini','scriere'],Comenzi:['id','data','client','sofer','produs','cantitate','unitate'],Scanari:['id','data','tip','client','cod_bara','produs','kg','utilizator'],Plan:['id','saptamana','produs','dimensiune','cantitate']};
function setup(){const ss=SpreadsheetApp.getActive();
 for(const k in SCHEMA){const s=ss.getSheetByName(k)||ss.insertSheet(k);if(s.getLastRow()===0)s.appendRow(SCHEMA[k]);}
 const u=ss.getSheetByName('Utilizatori');if(u.getLastRow()<2)u.appendRow(['admin','1234','admin','*','*']);
 const d=ss.getSheetByName('DimensiuniDoner');
 if(d.getLastRow()<2)[[5,3,7.5],[10,7.51,12.5],[15,12.51,17.5],[20,17.51,22.5],[25,22.51,27.5],[30,27.51,35],[40,35.01,45],[50,45.01,55],[60,55.01,70],[80,70.01,90],[100,90.01,200]].forEach(r=>d.appendRow(r));}
function doPost(e){let out;try{out=route(JSON.parse(e.postData.contents));}catch(err){out={error:String(err.message||err)};}
 return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);}
function rows_(n){const s=SpreadsheetApp.getActive().getSheetByName(n),v=s.getDataRange().getValues(),h=v.shift();
 return{s,h,rows:v.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])))};}
function route(q){
 if(q.action==='login'){const u=rows_('Utilizatori').rows.find(r=>String(r.utilizator)===String(q.username)&&String(r.parola)===String(q.password));
  if(!u)throw new Error('Utilizator sau parolă greșită');
  return{token:mk_(u),user:usr_(u)};}
 const me=usr_(chk_(q.token)),adm=me.rol==='admin';
 if(q.action==='me')return{user:me};
 if(!SCHEMA[q.sheet])throw new Error('Tabel invalid');
 if(q.action==='list'){if(q.sheet==='Utilizatori'&&!adm)throw new Error('Nu aveți permisiunea');const r=rows_(q.sheet);return{headers:r.h,rows:r.rows};}
 const can=adm||(['save','saveMany'].includes(q.action)&&['*',...me.scriere.split(',')].includes(q.sheet)&&me.scriere!=='');
 if(!can)throw new Error('Nu aveți permisiunea');
 const r=rows_(q.sheet);
 if(q.action==='saveMany'){const ix={};r.rows.forEach((x,i)=>ix[String(x[r.h[0]])]=i);const add=[];
  q.rows.forEach(o=>{const a=r.h.map(k=>o[k]??''),i=ix[String(o[r.h[0]])];if(i===undefined)add.push(a);else r.s.getRange(i+2,1,1,a.length).setValues([a]);});
  if(add.length)r.s.getRange(r.s.getLastRow()+1,1,add.length,r.h.length).setValues(add);return{ok:q.rows.length};}
 const k0=r.h[0],key=q.action==='save'?q.row[k0]:q.key,i=r.rows.findIndex(x=>String(x[k0])===String(key));
 if(q.action==='save'){const a=r.h.map(k=>q.row[k]??'');if(i<0)r.s.appendRow(a);else r.s.getRange(i+2,1,1,a.length).setValues([a]);return{ok:1};}
 if(q.action==='del'){if(i>=0)r.s.deleteRow(i+2);return{ok:1};}
 throw new Error('Operațiune invalidă');}
// ===== Sesiune persistentă: token semnat (HMAC), valabil ZILE zile; se invalidează dacă se schimbă parola =====
const ZILE=30;
function secret_(){const p=PropertiesService.getScriptProperties();let s=p.getProperty('SECRET');if(!s){s=Utilities.getUuid()+Utilities.getUuid();p.setProperty('SECRET',s);}return s;}
function sign_(t){return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(t,secret_()));}
function hp_(p){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(p))).slice(0,10);}
function usr_(u){return{utilizator:u.utilizator,rol:u.rol,pagini:String(u.pagini),scriere:String(u.scriere)};}
function mk_(u){const pl=Utilities.base64EncodeWebSafe(JSON.stringify({u:String(u.utilizator),h:hp_(u.parola),e:Date.now()+ZILE*864e5}));return pl+'.'+sign_(pl);}
function chk_(t){const bad=()=>new Error('Autentificare necesară din nou'),[a,b]=String(t||'').split('.');if(!a||!b||sign_(a)!==b)throw bad();
 const pl=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(a)).getDataAsString());if(pl.e<Date.now())throw bad();
 const c=CacheService.getScriptCache(),k='u:'+pl.u;let u=c.get(k);u=u?JSON.parse(u):null;
 if(!u){u=rows_('Utilizatori').rows.find(r=>String(r.utilizator)===pl.u);if(u)c.put(k,JSON.stringify(u),60);}
 if(!u||hp_(u.parola)!==pl.h)throw bad();return u;}
