// Rând „TOTAL” automat la baza tabelelor: se adună coloanele ale căror antet are atributul data-s
export function totaluri(root){root.querySelectorAll('table.tb').forEach(t=>{t.querySelectorAll('tfoot.gen').forEach(x=>x.remove());
  const hr=t.tHead&&t.tHead.rows[t.tHead.rows.length-1];if(!hr)return;const cols=[...hr.cells].map((c,i)=>c.hasAttribute('data-s')?i:-1).filter(i=>i>=0);if(!cols.length)return;
  const sums={};cols.forEach(i=>sums[i]=0);let n=0;
  [...t.tBodies].forEach(b=>[...b.rows].forEach(r=>{if(r.hidden||r.classList.contains('tt')||r.cells.length<hr.cells.length)return;n++;cols.forEach(i=>{const c=r.cells[i];if(!c)return;const inp=c.querySelector('input:not([type=checkbox]),select'),v=parseFloat(String(inp?inp.value:c.textContent).replace(',','.'));if(!isNaN(v))sums[i]+=v;});}));
  if(!n)return;const f=document.createElement('tfoot');f.className='gen';const tr=document.createElement('tr');tr.className='tt';
  for(let i=0;i<hr.cells.length;i++){const td=document.createElement('td');if(i===0)td.textContent='TOTAL';if(sums[i]!==undefined){td.className='r';td.textContent=+sums[i].toFixed(2);}tr.append(td);}
  f.append(tr);t.append(f);});}
