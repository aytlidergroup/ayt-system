// Secțiunea „Depozit”: subpagini în pagini/depozit/<id>.js
export async function render(el,u,sub){const m=await import('./depozit/'+(sub||'stoc')+'.js');return m.render(el,u);}
