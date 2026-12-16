// Secțiunea Locații: subpagini în pagini/locatii/<id>.js
export async function render(el,u,sub){const m=await import('./locatii/'+(sub||'harta')+'.js');return m.render(el,u);}
