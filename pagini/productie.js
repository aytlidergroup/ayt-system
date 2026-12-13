// Secțiunea Producție: fiecare subpagină este un fișier în pagini/productie/<id>.js (adăugați și în SUBS din index.html)
export async function render(el,u,sub){const m=await import('./productie/'+(sub||'plan')+'.js');return m.render(el,u);}
