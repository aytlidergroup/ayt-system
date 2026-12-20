// Secțiunea „Materii prime intrate”: subpagini în pagini/receptie/<id>.js
export async function render(el,u,sub){const m=await import('./receptie/'+(sub||'scan')+'.js');return m.render(el,u);}
