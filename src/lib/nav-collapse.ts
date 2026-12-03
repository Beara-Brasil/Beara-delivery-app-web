/**
 * Menu lateral recolhido no PC: chave do localStorage, atributo no <html> e o
 * script do <head> que aplica a escolha antes da primeira pintura.
 *
 * Fica fora do hook (que é "use client") porque o layout raiz, componente de
 * servidor, precisa do texto do script.
 */
export const NAV_COLLAPSE_STORAGE_KEY = "beara:nav-collapsed";
export const NAV_COLLAPSE_ATTRIBUTE = "data-nav-collapsed";

export const NAV_COLLAPSE_SCRIPT = `try{if(localStorage.getItem("${NAV_COLLAPSE_STORAGE_KEY}")==="1")document.documentElement.setAttribute("${NAV_COLLAPSE_ATTRIBUTE}","")}catch(e){}`;
