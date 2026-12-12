// Câmp de scanare + buton ⌨ pentru tastarea manuală a codului (când scannerul nu citește)
export function scanner(host,onScan){
  host.innerHTML='<div class="bar" style="flex-wrap:nowrap;align-items:stretch"><input style="flex:1" autocomplete="off" inputmode="none"><button class="btn" type="button" title="Tastați manual codul">⌨ Tastează</button><button class="btn p" type="button" hidden>OK</button></div>';
  const i=host.querySelector('input'),[kb,ok]=host.querySelectorAll('button');let man=false,on=true;
  i.placeholder='Scanați codul…';
  const send=()=>{const v=i.value;i.value='';onScan(v);if(man)i.focus();};
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();send();}};
  i.oninput=()=>{if(man&&/^\d{13}$/.test(i.value.trim()))send();};
  ok.onclick=send;
  kb.onclick=()=>{man=!man;i.inputMode=man?'numeric':'none';i.placeholder=man?'Tastați cele 13 cifre…':'Scanați codul…';ok.hidden=!man;kb.classList.toggle('p',man);kb.textContent=man?'📷 Scanare':'⌨ Tastează';i.blur();i.focus();};
  i.onblur=()=>{if(man||!on)return;setTimeout(()=>{const a=document.activeElement;if(host.isConnected&&(!a||a===document.body))i.focus();},200);};
  i.focus();
  return{focus:()=>i.focus(),stop:()=>{on=false;i.onblur=null;}};}
