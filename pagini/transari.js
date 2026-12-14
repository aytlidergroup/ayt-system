// Secțiunea Tranșare: subpagini în pagini/transari/<id>.js (adăugați și în SUBS din index.html)
export async function render(el,u,sub){const m=await import('./transari/'+(sub||'zilnic')+'.js');return m.render(el,u);}
