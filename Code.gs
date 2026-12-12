// Google Sheet > Extensions > Apps Script. یک بار setup() را اجرا کن، بعد Deploy > Web app (Anyone)
const SCHEMA={Products:['code','name','type','unit_kg'],Customers:['id','name','driver'],Drivers:['name'],DonerSizes:['size','min','max'],Recipes:['product','ingredient','qty_per_unit'],Users:['username','password','role','pages','write'],Orders:['id','date','customer','driver','product','qty','unit'],Scans:['id','date','type','customer','barcode','product','kg','user']};
function setup(){const ss=SpreadsheetApp.getActive();
 for(const k in SCHEMA){const s=ss.getSheetByName(k)||ss.insertSheet(k);if(s.getLastRow()===0)s.appendRow(SCHEMA[k]);}
 const u=ss.getSheetByName('Users');if(u.getLastRow()<2)u.appendRow(['admin','1234','admin','*','*']);
 const d=ss.getSheetByName('DonerSizes');
 if(d.getLastRow()<2)[[5,3,7.5],[10,7.51,12.5],[15,12.51,17.5],[20,17.51,22.5],[25,22.51,27.5],[30,27.51,35],[40,35.01,45],[50,45.01,55],[60,55.01,70],[80,70.01,90],[100,90.01,200]].forEach(r=>d.appendRow(r));}
function doPost(e){let out;try{out=route(JSON.parse(e.postData.contents));}catch(err){out={error:String(err.message||err)};}
 return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);}
function rows_(n){const s=SpreadsheetApp.getActive().getSheetByName(n),v=s.getDataRange().getValues(),h=v.shift();
 return{s,h,rows:v.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])))};}
function route(q){
 if(q.action==='login'){const u=rows_('Users').rows.find(r=>String(r.username)===String(q.username)&&String(r.password)===String(q.password));
  if(!u)throw new Error('Utilizator sau parolă greșită');
  const user={username:u.username,role:u.role,pages:String(u.pages),write:String(u.write)},t=Utilities.getUuid();
  CacheService.getScriptCache().put(t,JSON.stringify(user),21600);return{token:t,user};}
 const raw=CacheService.getScriptCache().get(q.token);if(!raw)throw new Error('Autentificare necesară din nou');
 const me=JSON.parse(raw),adm=me.role==='admin';
 if(!SCHEMA[q.sheet])throw new Error('Tabel invalid');
 if(q.action==='list'){if(q.sheet==='Users'&&!adm)throw new Error('Nu aveți permisiunea');const r=rows_(q.sheet);return{headers:r.h,rows:r.rows};}
 const can=adm||(q.action==='save'&&['*',...me.write.split(',')].includes(q.sheet)&&me.write!=='');
 if(!can)throw new Error('Nu aveți permisiunea');
 const r=rows_(q.sheet),k0=r.h[0],key=q.action==='save'?q.row[k0]:q.key,i=r.rows.findIndex(x=>String(x[k0])===String(key));
 if(q.action==='save'){const a=r.h.map(k=>q.row[k]??'');if(i<0)r.s.appendRow(a);else r.s.getRange(i+2,1,1,a.length).setValues([a]);return{ok:1};}
 if(q.action==='del'){if(i>=0)r.s.deleteRow(i+2);return{ok:1};}
 throw new Error('Operațiune invalidă');}
