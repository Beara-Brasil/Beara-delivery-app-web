/**
 * Parte mínima do cookie `userLocation`, sem dependências (LDMF-556).
 *
 * Fica separada de `user-location-cookie.ts` porque o `auth-provider`, que
 * entra em todas as telas, só precisa apagar o cookie no "Sair". Importar o
 * módulo inteiro levava junto o `geocode` para o pacote de todas as telas.
 */

/** Nome do cookie com o ponto da home. */
export const USER_LOCATION_COOKIE = "userLocation";

/** Evento que o header e a home escutam para reler o cookie. */
export const LOCATION_CHANGED_EVENT = "locationChanged";

/**
 * `Secure` em https: o cookie leva endereço e coordenada e não deve sair em
 * conexão sem criptografia. Em http (localhost) o navegador recusaria
 * gravar, então só entra no https.
 */
export function secureCookieAttribute(): string {
  return window.location.protocol === "https:" ? "; Secure" : "";
}

/**
 * Apaga o ponto da home e avisa quem escuta. Chamado no "Sair": num aparelho
 * compartilhado, a próxima pessoa não vê o endereço da anterior.
 */
export function clearUserLocation() {
  document.cookie = `${USER_LOCATION_COOKIE}=; path=/; max-age=0; SameSite=Lax${secureCookieAttribute()}`;
  window.dispatchEvent(new Event(LOCATION_CHANGED_EVENT));
}
