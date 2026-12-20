import{list,call}from'../../js/api.js';
import{editor,comprima,b64}from'../../js/factura.js';
import{modal}from'../../js/locatii.js';
export async function render(el,u){
  let H,L;try{[H,L]=(await Promise.all(['FacturiIntrate','FacturiLinii'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Scanare factură</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  el.innerHTML='<h2>Scanare factură</h2><div class="glass pnl"><div class="bar"><button class="btn p" id="cam" type="button">📷 Deschide camera</button><label class="btn" for="fi">+ Galerie</label><input id="fi" type="file" accept="image/*" multiple hidden><button class="btn p" id="an" type="button">🔎 Analizează</button><button class="btn d" id="rs" type="button">Reset</button></div><div class="thumbs mt" id="th"></div><div class="msg mt" id="ms">Faceți poze facturii (toate paginile) și apăsați „Analizează”. Verificați datele înainte de salvare.</div></div><div id="ed" class="mt"></div>';
  const $=i=>el.querySelector('#'+i);let photos=[];
  const ed=editor($('ed'),{H,L,u,onSaved:()=>{msg('Factura a fost salvată. Puteți scana alta sau o găsiți în „Facturi furnizori”.',1);}});
  const msg=(t,ok,bad)=>{const m=$('ms');m.className='msg mt'+(ok?' ok':bad?' bad':'');m.textContent=t;};
  function thumbs(){const t=$('th');t.innerHTML='';photos.forEach((p,i)=>{const d=document.createElement('div');d.className='thumb';d.innerHTML='<img alt=""><button type="button" title="Șterge">✕</button>';d.querySelector('img').src=p.url;d.querySelector('button').onclick=()=>{URL.revokeObjectURL(p.url);photos.splice(i,1);thumbs();};t.append(d);});}
  const adauga=async blob=>{const c=await comprima(blob);photos.push({blob:c,url:URL.createObjectURL(c)});thumbs();};
  $('fi').onchange=async()=>{for(const f of [...($('fi').files||[])])await adauga(f);$('fi').value='';};
  // cameră (getUserMedia) cu previzualizare; dacă nu e disponibilă, se deschide galeria
  $('cam').onclick=async()=>{let stream=null;const o=document.createElement('div');o.className='cam';o.innerHTML='<div class="cams"><video autoplay playsinline muted></video><img hidden alt=""></div><div class="camb live"><button type="button" class="btn" data-a="x">Închide</button><button type="button" class="btn p" data-a="s">Fă poză</button></div><div class="camb conf" hidden><button type="button" class="btn" data-a="r">Refă</button><button type="button" class="btn p" data-a="ok">OK</button></div>';
    document.body.append(o);const v=o.querySelector('video'),im=o.querySelector('img');let tmp=null;const stop=()=>{if(stream)stream.getTracks().forEach(t=>t.stop());o.remove();};
    try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});v.srcObject=stream;}catch(e){stop();$('fi').click();return;}
    o.addEventListener('click',async e=>{const a=e.target.dataset&&e.target.dataset.a;if(!a)return;
      if(a==='x')stop();
      if(a==='s'){const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;if(!c.width)return;c.getContext('2d').drawImage(v,0,0);tmp=await new Promise(r=>c.toBlob(r,'image/jpeg',.92));im.src=URL.createObjectURL(tmp);im.hidden=false;v.hidden=true;o.querySelector('.live').hidden=true;o.querySelector('.conf').hidden=false;}
      if(a==='r'){tmp=null;im.hidden=true;v.hidden=false;o.querySelector('.live').hidden=false;o.querySelector('.conf').hidden=true;}
      if(a==='ok'){const b=tmp;stop();if(b)await adauga(b);}});};
  $('an').onclick=async()=>{if(!photos.length){msg('Mai întâi faceți sau alegeți o poză.',0,1);return;}$('an').disabled=true;msg('Se analizează factura cu Gemini… (poate dura până la un minut)');
    try{const images=[];for(const p of photos)images.push({mimeType:'image/jpeg',base64:await b64(p.blob)});const r=await call('extractFactura',{images}),inv=r.invoice||{},items=(inv.items||[]).map((it,i)=>({nr_crt:it.nr_crt||String(i+1),produs:it.produs||'',um:it.um||'',cant:it.cant||'',pret:it.pret||'',valoare:it.valoare||'',tva:it.tva||'',lot:it.lot||'',prod:it.prod||'',exp:it.exp||''}));
      ed.set({furnizor:inv.furnizor||'',cif_furnizor:inv.cif_furnizor||'',client:inv.client||'',cif_client:inv.cif_client||'',nr_factura:inv.nr_factura||'',data_factura:inv.data_factura||'',scadent_la:inv.scadent_la||'',moneda:inv.moneda||'RON',total_factura:inv.total_factura||''},items);
      msg('Analiză terminată ('+items.length+' linii). Verificați datele și apăsați „Salvează factura”.',1);}
    catch(e){msg('Eroare: '+e.message,0,1);}finally{$('an').disabled=false;}};
  $('rs').onclick=()=>{photos.forEach(p=>URL.revokeObjectURL(p.url));photos=[];thumbs();ed.reset();msg('Resetat.');};}
