// Google Sheet > Extensions > Apps Script. Rulați setup() o dată (după fiecare actualizare), apoi Deploy > Manage deployments > New version
const SCHEMA={/*CORE*/Secvente:['nume','valoare'],Articole:['id','cod','denumire','tip_articol','categorie_id','um_baza','kg_per_buc','mod_receptie','tip_vanzare','sarja_kg','valabilitate_zile','urmarire_lot','ordine_afisare','activ','depozit_implicit_id'],CategoriiArticole:['id','tip_articol','denumire','ordine'],Situri:['id','denumire','adresa'],Depozite:['id','sit_id','denumire','tip_depozit','activ'],Loturi:['id','cod_lot','articol_id','data_creare','data_productie','data_expirare','lot_furnizor','sursa_tip','sursa_id','activ','pret_kg','pret_sursa'],LoturiLegaturi:['id','lot_copil_id','lot_parinte_id','kg_parinte','tip','sursa_tip','sursa_id'],StocCurent:['cheie','articol_id','lot_id','depozit_id','kg','buc'],MiscariStoc:['id','data_ora','articol_id','lot_id','depozit_id','tip_miscare','cantitate_kg','cantitate_buc','sursa_tip','sursa_id','transfer_id','utilizator','observatii','stornat_de'],Furnizori:['id','nume','cif','alias','carcas','activ'],ArticoleFurnizor:['id','furnizor_id','denumire_furnizor','articol_id','um_furnizor','factor_kg','depozit_id','activ'],Receptii:['id','data_receptie','furnizor_id','tip_receptie','factura_id','nr_factura_ref','depozit_id','stare','observatii','utilizator','creat','finalizat'],ReceptiiLinii:['id','receptie_id','nr_crt','articol_id','depozit_id','lot_id','cantitate_buc','cantitate_kg','den_furnizor','um_factura','cant_factura','lot_furnizor','data_productie','data_expirare','factura_linie_id','ignorat','observatii','pret_kg','loturi_pret','corecteaza_kg','aplica_date'],Produse:['cod','denumire','tip','kg_unitate','ordine'],Setari:['cheie','valoare'],TipuriAnimale:['nume','mod','ordine'],ProduseCarcasa:['nume','cod'],IntrariAnimale:['id','data','furnizor','nr_factura','observatii','stare','creat','utilizator','finalizat','furnizor_id','depozit_id','loturi_info'],IntrariAnimaleLinii:['id','intrare','tip','grup','cod','p1','p2','p3','p4','nr','kg','nota','ordine','articol_id','lot_id'],ComenziFurnizori:['id','saptamana','furnizor','produs','cod_materie','luni','marti','miercuri','joi','vineri','sambata','duminica','observatii','um','kg_buc','furnizor_id','articol_id'],FacturiIntrate:['id','data_factura','nr_factura','furnizor','cif_furnizor','client','cif_client','scadent_la','moneda','total_factura','creat','utilizator','furnizor_id','receptie_id'],FacturiLinii:['id','factura','nr_crt','produs','um','cant','pret','valoare','tva','lot','prod','exp'],Clienti:['id','denumire','activ'],ProduseClient:['id','client','produs','pret'],Soferi:['nume'],DimensiuniDoner:['dimensiune','min','max'],MateriiPrime:['cod','denumire','categorie','pret_kg','sarja'],Retete:['id','produs','materie','procent'],ReteteSemi:['id','semi','materie','procent'],Utilizatori:['utilizator','parola','rol','pagini','scriere'],Comenzi:['id','data','client','sofer','produs','cantitate','unitate','portal'],Scanari:['id','data','tip','client','cod_bara','produs','kg','utilizator','sofer','linie'],DimensiuniBurger:['gramaj'],Livrari:['id','data','sofer','client','status','ora','utilizator'],OrdineCurse:['id','sofer','client','ordine'],Chat:['id','data','ora','sender','text'],Plan:['id','saptamana','produs','dimensiune','cantitate'],Transari:['id','data','categorie','animale','kg','pret_animal','taieturi','formule','depozit_sursa_id','depozit_dest_id','depozite','pret_sursa','pret_manual','stare','finalizat','loturi','cost_total','alocari'],TransariCategorii:['id','denumire','ordine','articol_id'],TransariTaieturi:['id','categorie','denumire','ordine','articol_id'],TransariPreturi:['id','categorie','taietura','pret','de_la']};
function setup(){const ss=SpreadsheetApp.getActive();
 for(const k in SCHEMA){const s=ss.getSheetByName(k)||ss.insertSheet(k);if(s.getLastRow()===0)s.appendRow(SCHEMA[k]);}
 migr_(ss);
 const u=ss.getSheetByName('Utilizatori');if(u.getLastRow()<2)u.appendRow(['admin','1234','admin','*','*']);
 const d=ss.getSheetByName('DimensiuniDoner');
 if(d.getLastRow()<2)[[5,3,7.5],[10,7.51,12.5],[15,12.51,17.5],[20,17.51,22.5],[25,22.51,27.5],[30,27.51,35],[40,35.01,45],[50,45.01,55],[60,55.01,70],[80,70.01,90],[100,90.01,200]].forEach(r=>d.appendRow(r));
 if(!ss.getSheetByName('LOCATION')){const l=ss.insertSheet('LOCATION');l.appendRow(['Number','Name','Address','MapAddress','Longitude','Latitude','Region','City','Detali','Photo']);}
 const se=ss.getSheetByName('Setari');if(se.getLastRow()<2)se.getRange(2,1,2,2).setValues([['plan_min',2.5],['plan_max',3.5]]);
 const ta=ss.getSheetByName('TipuriAnimale');if(ta.getLastRow()<2)ta.getRange(2,1,6,3).setValues([['Manzat','carcasa',1],['Superioara','carcasa',2],['Vita','carcasa',3],['Oaie','bucati',4],['Oaie slab','bucati',5],['Miel','bucati',6]]);
 const pcs=ss.getSheetByName('ProduseCarcasa');if(pcs.getLastRow()<2){const n=['PULPA VITA','PIEPT VITA','PRAPUR','BURTA','COADA','FICAT','LIMBA','CARNE LUCRA VITA','OAIE TEST','INIMA'];pcs.getRange(2,1,n.length,2).setValues(n.map(x=>[x,'']));}
 const db=ss.getSheetByName('DimensiuniBurger');if(db.getLastRow()<2)db.getRange(2,1,6,1).setValues([[80],[100],[130],[150],[180],[200]]);
 const tc=ss.getSheetByName('TransariCategorii');
 if(tc.getLastRow()<2){const D=['Manzat','Vita Superioara','Vita adulta','Oaie'];tc.getRange(2,1,D.length,3).setValues(D.map((n,i)=>[i+1,n,i+1]));
  const L=['Gat Cu Os','Piept Cu Os','Piept Fara Os','Piept Fasonat (Felii Uscate)','Rasol Cu Os','Spata Cu Os','Spata Fara Os','Pulpa Cu Os','Pulpa Fara Os','Pulpa Fasonat','Antricot Cu Os','Antricot Fara Os','Vrabioara Fara Os','Vrabioara Fasonat','Muschi Ne Fasonat','Muschi Fasonat','T-Bon','CML','OASE','Seu','Coada','Tomahawk','Felii (pulpa, spata)'],rows=[];let id=1;
  D.forEach((n,ci)=>L.forEach((t,i)=>rows.push([id++,ci+1,t,i+1])));const tt=ss.getSheetByName('TransariTaieturi');if(tt.getLastRow()<2)tt.getRange(2,1,rows.length,4).setValues(rows);}
 seedCore_();
 if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='actualizeazaClienti'))ScriptApp.newTrigger('actualizeazaClienti').timeBased().everyDays(1).atHour(3).create();}
function migr_(ss){
 const hd=n=>{const s=ss.getSheetByName(n);return[s,s.getRange(1,1,1,Math.max(1,s.getLastColumn())).getValues()[0]];};
 let[c,h]=hd('Clienti');const i=h.indexOf('sofer');
 if(i>=0&&h.indexOf('activ')<0){c.getRange(1,i+1).setValue('activ');if(c.getLastRow()>1)c.getRange(2,i+1,c.getLastRow()-1,1).setValue('Activ');}
 {const[ps,ph]=hd('Produse');if(ph.indexOf('ordine')<0&&(!ph[4]||!SCHEMA.Produse.includes(ph[4])))ps.getRange(1,5).setValue('ordine');}   // coloana E = ordinea produselor
 const r=ss.getSheetByName('Retete');if(r.getRange(1,1).getValue()==='produs'){r.clear();r.appendRow(SCHEMA.Retete);}
 for(const k in SCHEMA){const[s,hh]=hd(k);SCHEMA[k].forEach(col=>{if(hh.indexOf(col)<0){s.getRange(1,s.getLastColumn()+1).setValue(col);hh.push(col);}});}
 const[c2,h2]=hd('Clienti'),ai=h2.indexOf('activ');if(c2.getLastRow()>1){const v=c2.getRange(2,ai+1,c2.getLastRow()-1,1).getValues();c2.getRange(2,ai+1,v.length,1).setValues(v.map(x=>[x[0]===''?'Activ':x[0]]));}}
// Clienții fără comenzi de 60 de zile devin Inactivi (rulează zilnic prin trigger, sau din Admin > Clienți)
function actualizeazaClienti(){const C=rows_('Clienti'),O=rows_('Comenzi').rows,last={},lim=Date.now()-60*864e5;
 O.forEach(o=>{if(+o.cantitate>0){const t=dt_(o.data);if(t&&(!last[o.client]||t>last[o.client]))last[o.client]=t;}});
 const ci=C.h.indexOf('activ');let n=0;
 C.rows.forEach((r,i)=>{const t=last[r.denumire];if(t&&t<lim&&String(r.activ)!=='Inactiv'){C.s.getRange(i+2,ci+1).setValue('Inactiv');n++;}});return n;}
function dt_(v){if(v instanceof Date)return v.getTime();const t=new Date(String(v).slice(0,10)+'T12:00:00');return isNaN(t)?0:t.getTime();}
function react_(names){const C=rows_('Clienti'),ci=C.h.indexOf('activ');[...new Set(names)].forEach(n=>{const i=C.rows.findIndex(r=>r.denumire===n);if(i>=0&&String(C.rows[i].activ)==='Inactiv')C.s.getRange(i+2,ci+1).setValue('Activ');});}
function doPost(e){let out;try{const q=JSON.parse(e.postData.contents);if(q&&typeof q.fn==='string'&&!q.action&&typeof PO_doPost==='function')return PO_doPost(e);   // cererile portalului clienților (fn) merg la Portal_Cod.gs
  out=route(q);}catch(err){out={error:String(err.message||err)};}
 return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);}
function azi_(){const ss=SpreadsheetApp.getActive();return Utilities.formatDate(new Date(),ss.getSpreadsheetTimeZone(),'yyyy-MM-dd');}
function dstr_(v){return v instanceof Date?Utilities.formatDate(v,SpreadsheetApp.getActive().getSpreadsheetTimeZone(),'yyyy-MM-dd'):String(v).slice(0,10);}
function rows_(n){const s=SpreadsheetApp.getActive().getSheetByName(n),v=s.getDataRange().getValues(),h=v.shift();
 return{s,h,rows:v.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])))};}
function route(q){
 if(q.action==='login'){const u=rows_('Utilizatori').rows.find(r=>String(r.utilizator)===String(q.username)&&String(r.parola)===String(q.password));
  if(!u)throw new Error('Utilizator sau parolă greșită');
  return{token:mk_(u),user:usr_(u)};}
 const me=usr_(chk_(q.token)),adm=me.rol==='admin';
 if(q.action==='me')return{user:me};
 if(q.action==='migrareArticole'){if(!adm)throw new Error('Nu aveți permisiunea');return migrareArticole();}
 if(q.action==='clientiAuto'){if(!adm)throw new Error('Nu aveți permisiunea');return{ok:actualizeazaClienti()};}
 const wr=sh=>adm||me.scriere==='*'||me.scriere.split(',').includes(sh);
 if(q.action==='extractFactura'){if(!wr('FacturiIntrate'))throw new Error('Nu aveți permisiunea');return extract_(q);}
 if(/^(stoc|lot|recep|animale|transare)[A-Z]/.test(q.action||''))return stocRoute_(q,me,wr);
 if(q.action==='locGetAll')return locAll_();
 if(q.action==='locPhoto')return{photo:String(locSheet_().getRange(+q.row,10).getValue()||'')};
 if(q.action==='locUpdate'||q.action==='locAdd'){if(!wr('LOCATION'))throw new Error('Nu aveți permisiunea');return q.action==='locUpdate'?locUpd_(q.d):locAdd_(q.d);}
 if(q.action==='chatList')return chatList_(q);
 if(q.action==='chatSend')return chatSend_(q,me);
 if(!SCHEMA[q.sheet])throw new Error('Tabel invalid');
 if(q.action==='list'){if(q.sheet==='Utilizatori'&&!adm)throw new Error('Nu aveți permisiunea');const r=rows_(q.sheet);return{headers:r.h,rows:r.rows};}
 if(q.action==='del'&&q.sheet==='MateriiPrime')throw new Error('Materiile prime nu pot fi șterse (sunt folosite în rețete).');
 const w=me.scriere==='*'||me.scriere.split(',').includes(q.sheet);
 const can=adm||(w&&(['save','saveMany'].includes(q.action)||(q.action==='del'&&!['Scanari','Utilizatori'].includes(q.sheet))));
 if(!can)throw new Error('Nu aveți permisiunea');
 if(META[q.sheet])return coreCrud_(q);
 const r=rows_(q.sheet),ptz=['Comenzi','Scanari'].includes(q.sheet),az=ptz?azi_():'';
 const veche=o=>ptz&&o&&o.data!==undefined&&o.data!==''&&dstr_(o.data)<az,eroare=()=>new Error('Zi trecută: înregistrările din zilele anterioare nu mai pot fi modificate.');
 if(q.action==='saveMany'){const ix={};r.rows.forEach((x,i)=>ix[String(x[r.h[0]])]=i);const add=[],nou=q.rows.map(o=>ix[String(o[r.h[0]])]===undefined);
  q.rows.forEach(o=>{const j=ix[String(o[r.h[0]])];if(veche(o)||(j!==undefined&&veche(r.rows[j])))throw eroare();});
  q.rows.forEach(o=>{const a=r.h.map(k=>o[k]??''),i=ix[String(o[r.h[0]])];if(i===undefined)add.push(a);else r.s.getRange(i+2,1,1,a.length).setValues([a]);});
  if(add.length)r.s.getRange(r.s.getLastRow()+1,1,add.length,r.h.length).setValues(add);
  if(q.sheet==='Comenzi')react_(q.rows.filter(o=>+o.cantitate>0).map(o=>o.client));hook_(q.sheet,q.rows,me,nou);return{ok:q.rows.length};}
 const k0=r.h[0],key=q.action==='save'?q.row[k0]:q.key,i=r.rows.findIndex(x=>String(x[k0])===String(key));
 if((q.action==='save'&&(veche(q.row)||(i>=0&&veche(r.rows[i]))))||(q.action==='del'&&i>=0&&veche(r.rows[i])))throw eroare();
 if(q.action==='save'){const a=r.h.map(k=>q.row[k]??'');if(i<0)r.s.appendRow(a);else r.s.getRange(i+2,1,1,a.length).setValues([a]);
  if(q.sheet==='Comenzi'&&+q.row.cantitate>0)react_([q.row.client]);hook_(q.sheet,[q.row],me,[i<0]);return{ok:1};}
 if(q.action==='del'){if(i>=0){const vechi=r.rows[i];r.s.deleteRow(i+2);hookDel_(q.sheet,vechi);}return{ok:1};}
 throw new Error('Operațiune invalidă');}
// ===== Extragere factură cu Gemini (cheia în Script properties: GEMINI_KEY; modelul opțional: GEMINI_MODEL) =====
const PROMPT_FACTURA='Ești un sistem de extragere a datelor din facturi românești (scanate sau fotografiate; pot fi mai multe pagini ale aceleiași facturi). Răspunde DOAR cu un JSON valid de forma {"furnizor":"","cif_furnizor":"","client":"","cif_client":"","nr_factura":"","data_factura":"YYYY-MM-DD","scadent_la":"YYYY-MM-DD","moneda":"RON","total_factura":"","items":[{"nr_crt":"","produs":"","um":"","cant":"","pret":"","valoare":"","tva":"","lot":"","prod":"","exp":""}]}. Reguli: numerele ca text cu punct zecimal și fără separator de mii; datele în format YYYY-MM-DD; dacă un câmp lipsește lasă șirul gol; extrage TOATE liniile de produse din toate paginile; nu inventa valori; "tva" este valoarea TVA a liniei (dacă lipsește, procentul); "lot", "prod" (data producției) și "exp" (data expirării) doar dacă apar pe linie.';
function extract_(q){const P=PropertiesService.getScriptProperties(),key=P.getProperty('GEMINI_KEY');if(!key)throw new Error('Lipsește cheia Gemini: Apps Script > Project Settings > Script properties > GEMINI_KEY.');
 const model=P.getProperty('GEMINI_MODEL')||'gemini-2.0-flash',parts=[{text:PROMPT_FACTURA}];(q.images||[]).forEach(im=>parts.push({inline_data:{mime_type:im.mimeType||'image/jpeg',data:im.base64}}));
 if(parts.length<2)throw new Error('Nu există nicio imagine.');
 const r=UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent?key='+encodeURIComponent(key),{method:'post',contentType:'application/json',payload:JSON.stringify({contents:[{parts:parts}],generationConfig:{temperature:0,responseMimeType:'application/json'}}),muteHttpExceptions:true});
 const code=r.getResponseCode(),txt=r.getContentText();if(code!==200)throw new Error('Gemini '+code+': '+txt.slice(0,300));
 const j=JSON.parse(txt),pt=(((j.candidates||[])[0]||{}).content||{}).parts,s=pt&&pt[0]&&pt[0].text;if(!s)throw new Error('Răspuns gol de la Gemini.');
 let inv;try{inv=JSON.parse(String(s).replace(/^```json\s*|```\s*$/g,'').trim());}catch(e){throw new Error('Răspuns invalid de la Gemini.');}return{invoice:inv};}
// ===== LOCATION (foaia cu locații: A=Number B=Name C=Address D=MapAddress E=Longitude F=Latitude G=Region H=City I=Detali J=Photo) =====
function locSheet_(){const s=SpreadsheetApp.getActive().getSheetByName('LOCATION');if(!s)throw new Error('Foaia LOCATION lipsește. Copiați-o în acest Google Sheet sau rulați setup().');return s;}
function locAll_(){const s=locSheet_(),n=s.getLastRow();if(n<2)return{data:[],cityOptions:[]};const v=s.getRange(2,1,n-1,10).getValues(),rows=[],cs={};
 v.forEach((r,i)=>{if(!r[0]&&!r[1])return;const city=String(r[7]||'').trim();if(city)cs[city]=1;
  rows.push({rowIndex:i+2,number:r[0],name:r[1],address:r[2],mapAddress:r[3],lng:r[4],lat:r[5],region:String(r[6]||'').trim(),hValue:city,detali:String(r[8]||'').trim(),photo:String(r[9]||'').trim()?'1':''});});
 return{data:rows,cityOptions:Object.keys(cs).sort((a,b)=>a.localeCompare(b,'ro'))};}
function locRow_(o,keepPhoto){return[o.number||'',o.name||'',o.address||'',o.mapAddress||'',o.lng||'',o.lat||'',o.region||'',o.region||'',o.detali||'',o.photo===undefined?keepPhoto:(o.photo||'')];}
function locUpd_(o){const s=locSheet_(),r=Number(o&&o.rowIndex);if(!(r>=2&&r<=s.getMaxRows()))throw new Error('Rând invalid');const keep=s.getRange(r,10).getValue();s.getRange(r,1,1,10).setValues([locRow_(o,keep)]);return{ok:1};}
function locAdd_(o){locSheet_().appendRow(locRow_(o,''));return{ok:1};}
// ===== Chat zilnic: se păstrează doar mesajele de azi =====
function chatDay_(){const ss=SpreadsheetApp.getActive();return Number(Utilities.formatDate(new Date(),ss.getSpreadsheetTimeZone(),'yyyyMMdd'));}
function chatClean_(sh,today){const v=sh.getDataRange().getValues();for(let i=v.length-1;i>=1;i--)if(Number(v[i][1])!==today)sh.deleteRow(i+1);}
function chatList_(q){const sh=SpreadsheetApp.getActive().getSheetByName('Chat'),t=chatDay_();chatClean_(sh,t);const v=sh.getDataRange().getValues();v.shift();
 return{today:t,messages:v.filter(r=>+r[0]>(+q.since||0)).map(r=>({id:+r[0],time:String(r[2]),sender:String(r[3]),text:String(r[4])})).sort((a,b)=>a.id-b.id)};}
function chatSend_(q,me){const sh=SpreadsheetApp.getActive().getSheetByName('Chat'),t=chatDay_(),tx=String(q.text||'').trim().slice(0,500);if(!tx)throw new Error('Mesaj gol');
 chatClean_(sh,t);sh.appendRow([Date.now(),t,Utilities.formatDate(new Date(),SpreadsheetApp.getActive().getSpreadsheetTimeZone(),'HH:mm'),me.utilizator,tx]);return{ok:1};}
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
