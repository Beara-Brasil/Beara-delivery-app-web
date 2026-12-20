/**
 * TEMPORÁRIO, só para testar a página de emergência no preview da Vercel.
 * REMOVER ANTES DO MERGE (PR 338).
 *
 * Com o cookie ligado, o proxy responde 502 como se o back tivesse caído,
 * sem mexer no back de verdade. Liga e desliga por /api/simular-queda.
 * Nunca vale na produção.
 */
export const OUTAGE_SIMULATION_COOKIE = "simular-queda";

export function isOutageSimulationAllowed(): boolean {
  return process.env.VERCEL_ENV !== "production";
}
