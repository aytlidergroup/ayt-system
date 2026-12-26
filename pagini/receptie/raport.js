import{list}from'../../js/api.js';
import{today,nd}from'../../js/utile.js';
import{normName}from'../../js/locatii.js';
import{esteCarcas,potrivit,nrParti,kgAnimal,nrAnimale}from'../../js/furnizori.js';
import{docHtml,bara,subDefault,FIRMA}from'../../js/raport.js';
const r2=v=>+(+v).toFixed(2),zi=d=>{const m=String(d).match(/^(\d{4})-(\d\d)-(\d\d)/);return m?m[3]+'.'+m[2]+'.'+m[1]:String(d||'');},T=v=>String(r2(v));
export async function render(el,u){
  let IA,IL,FU,TA,H;
  try{[IA,IL,FU,TA,H]=(await Promise.all(['IntrariAnimale','IntrariAnimaleLinii','Furnizori','TipuriAnimale','FacturiIntrate'].map(list))).map(x=>x.rows);}
  catch(e){el.innerHTML='<h2>Rapoarte furnizori</h2><p class="err"></p>';el.querySelector('.err').textContent=e.message+' — actualizați Cod.gs, rulați setup() și faceți New version.';return;}
  const luna=today().slice(0,8)+'01';
  el.innerHTML='<h2>Rapoarte furnizori</h2><div class="glass pnl"><div class="bar"><label class="gr">Furnizor<select id="f"></select></label><label>De la<input type="date" id="a"></label><label>Până la<input type="date" id="b"></label><label class="chk"><span>Include și intrările provizorii</span><input type="checkbox" id="p"></label></div><p class="mut">Raportul se poate descărca ca Excel, PDF (pentru trimitere) sau se poate tipări — toate cu aceeași formă.</p></div><div id="bx"></div><div class="glass pnl mt" id="pv" style="background:#fff;color:#0f172a"></div>';
  const $=i=>el.querySelector('#'+i);
  const nume=[...new Set([...FU.map(f=>f.nume),...IA.map(h=>h.furnizor),...H.map(h=>h.furnizor)].filter(Boolean))].sort((x,y)=>x.localeCompare(y));
  $('f').innerHTML=nume.map(n=>'<option>'+String(n).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</option>').join('');
  const pref=FU.find(f=>esteCarcas(f.carcas));if(pref)$('f').value=pref.nume;$('a').value=luna;$('b').value=today();
  function construieste(){const nm=$('f').value,a=$('a').value||'0000-00-00',b=$('b').value||'9999-99-99',F=FU.find(x=>x.nume===nm)||null;
    const hs=IA.filter(h=>normName(h.furnizor)===normName(nm)&&nd(h.data)>=a&&nd(h.data)<=b&&($('p').checked||h.stare==='final')).sort((x,y)=>(nd(x.data)+String(x.creat)).localeCompare(nd(y.data)+String(y.creat)));
    const nrI=h=>{const zz=hs.filter(x=>nd(x.data)===nd(h.data));return zz.indexOf(h)+1;},lin=h=>IL.filter(l=>String(l.intrare)===String(h.id)),sec=[];
    const tipuri=TA.slice().sort((x,y)=>(+x.ordine||99)-(+y.ordine||99));
    if(hs.length){
      const rs=[];let tn=0,tk=0,ti=0;tipuri.forEach(t=>{const m=[];hs.forEach(h=>lin(h).filter(l=>(l.tip==='animal'||l.tip==='bucati')&&normName(l.grup)===normName(t.nume)).forEach(l=>m.push([h,l])));if(!m.length)return;
        const n=m.reduce((s,[h,l])=>s+nrAnimale(l),0),kg=m.reduce((s,[h,l])=>s+(l.tip==='animal'?kgAnimal(l):(+l.kg||0)),0),ni=new Set(m.map(([h])=>h.id)).size;tn+=n;tk+=kg;ti+=ni;rs.push([t.nume,String(ni),T(n),T(kg),n?T(kg/n):'']);});
      if(rs.length)sec.push({titlu:'Sumar pe tip de animal',cap:['Tip','Intrări','Animale / buc','Kg','Kg mediu'],randuri:rs,total:[['TOTAL',String(ti),T(tn),T(tk),tn?T(tk/tn):'']],note:'Animale: 4 bucăți = 1 animal; 2 bucăți = 0,5; 1 bucată = 0,25.'});
      sec.push({titlu:'Intrări',cap:['Data','Intrarea','Nr. factură','Animale / buc','Kg animale','Produse (kg)','Stare'],randuri:hs.map(h=>{const L=lin(h),an=L.filter(l=>l.tip==='animal'||l.tip==='bucati');return[zi(nd(h.data)),String(nrI(h)),h.nr_factura||'',T(an.reduce((s,l)=>s+nrAnimale(l),0)),T(an.reduce((s,l)=>s+(l.tip==='animal'?kgAnimal(l):(+l.kg||0)),0)),T(L.filter(l=>l.tip==='produs').reduce((s,l)=>s+(+l.kg||0),0)),h.stare==='final'?'Final':'Provizoriu'];})});
      const an=[];hs.forEach(h=>lin(h).filter(l=>l.tip==='animal').sort((x,y)=>String(x.grup).localeCompare(String(y.grup))||String(x.cod).localeCompare(String(y.cod))).forEach(l=>an.push([zi(nd(h.data)),String(nrI(h)),l.grup,l.cod||'',l.p1===''?'':T(l.p1),l.p2===''?'':T(l.p2),l.p3===''?'':T(l.p3),l.p4===''?'':T(l.p4),T(kgAnimal(l)),String(nrParti(l)/4)])));
      if(an.length)sec.push({titlu:'Detaliu animale (pulpa / piept)',cap:['Data','Intrarea','Tip','Cod','Pulpa 1','Piept 1','Pulpa 2','Piept 2','Total kg','Animal'],randuri:an,total:[['TOTAL','','','','','','','',T(an.reduce((s,x)=>s+(+x[8]||0),0)),T(an.reduce((s,x)=>s+(+x[9]||0),0))]]});
      const bu=[];hs.forEach(h=>lin(h).filter(l=>l.tip==='bucati').forEach(l=>bu.push([zi(nd(h.data)),String(nrI(h)),l.grup,T(l.nr||0),T(l.kg||0)])));
      if(bu.length)sec.push({titlu:'Animale la bucată (număr + kg)',cap:['Data','Intrarea','Tip','Nr. bucăți','Kg'],randuri:bu,total:[['TOTAL','','',T(bu.reduce((s,x)=>s+(+x[3]||0),0)),T(bu.reduce((s,x)=>s+(+x[4]||0),0))]]});
      const pr=[];hs.forEach(h=>lin(h).filter(l=>l.tip==='produs').forEach(l=>pr.push([zi(nd(h.data)),String(nrI(h)),l.grup||'',T(l.kg||0),l.nota||''])));
      if(pr.length)sec.push({titlu:'Produse prelucrate (kg)',cap:['Data','Intrarea','Produs','Kg','Observații'],randuri:pr,total:[['TOTAL','','',T(pr.reduce((s,x)=>s+(+x[3]||0),0)),'']]});}
    const fa=H.filter(h=>{const d=nd(h.data_factura)||String(h.creat||'').slice(0,10);return d>=a&&d<=b&&potrivit(F,nm,h);}).sort((x,y)=>String(nd(x.data_factura)).localeCompare(String(nd(y.data_factura))));
    if(fa.length)sec.push({titlu:'Facturi scanate',cap:['Data','Nr. factură','Total factură','Monedă'],randuri:fa.map(h=>[zi(nd(h.data_factura)),h.nr_factura||'',T(h.total_factura||0),h.moneda||''])});
    return{firma:FIRMA,titlu:'Raport furnizor — '+nm,sub:subDefault('Perioada '+zi(a)+' – '+zi(b)),sectiuni:sec.length?sec:[{titlu:'',cap:['Informație'],randuri:[['Nicio intrare sau factură în perioada aleasă.']]}]};}
  const pv=()=>{$('pv').innerHTML=docHtml(construieste());};
  $('bx').append(bara(construieste));['f','a','b','p'].forEach(i=>$(i).onchange=pv);pv();}
