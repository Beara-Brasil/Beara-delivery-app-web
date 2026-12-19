/**
 * O back está fora do ar? Visto pelas respostas do proxy (`/api/proxy`).
 *
 * O proxy responde 502 quando não consegue falar com o back e 504 quando ele
 * passa de 90 s sem responder; 503 é o que a hospedagem do back devolve
 * quando ele está parado. Qualquer outra resposta do proxy quer dizer que o
 * back respondeu, e o aviso some.
 *
 * Erro de rede antes do proxy (sem internet, Vercel fora) não conta: aí o
 * problema não é o back, e a página de emergência nem abriria.
 *
 * Estado só em memória: recarregar a página começa como "no ar" até a
 * primeira resposta.
 */

const OUTAGE_STATUSES = new Set([502, 503, 504]);

let backendDown = false;
const listeners = new Set<() => void>();

export function isBackendOutageStatus(status: number): boolean {
  return OUTAGE_STATUSES.has(status);
}

function setBackendDown(value: boolean) {
  if (backendDown === value) return;
  backendDown = value;
  listeners.forEach((listener) => listener());
}

/** Chamado pelo `apiRequest` a cada resposta do proxy. */
export function reportBackendResponse(status: number) {
  setBackendDown(isBackendOutageStatus(status));
}

export function isBackendDown(): boolean {
  return backendDown;
}

export function subscribeBackendStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Só para testes: volta ao estado inicial. */
export function resetBackendStatusForTests() {
  backendDown = false;
  listeners.clear();
}
