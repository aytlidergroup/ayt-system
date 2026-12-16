// Secțiunea Ieșire: scanare + curse șoferi (subpagini în pagini/iesire/<id>.js)
export async function render(el,u,sub){const m=await import('./iesire/'+(sub||'scanare')+'.js');return m.render(el,u);}
