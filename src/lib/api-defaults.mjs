/**
 * Back padrão quando nem `API_URL` nem `NEXT_PUBLIC_API_URL` estão definidas
 * (LDMF-557).
 *
 * Antes o padrão era sempre o banco real: quem rodava `pnpm dev` sem `.env`
 * escrevia em produção. Agora:
 * - fora da Vercel (computador, Jenkins, e2e local): back de teste;
 * - na Vercel: banco real, como antes, para nenhum deploy quebrar por falta
 *   de variável.
 *
 * Arquivo `.mjs` porque o `next.config.mjs` também lê daqui.
 */

/** Back de produção (banco real). */
export const PRODUCTION_API_URL = "https://bearsystem.tech";

/** Back de teste. */
export const TEST_API_URL = "https://like-delivery-backend.onrender.com";

/**
 * @param {boolean} [onVercel] A Vercel define `VERCEL=1` no build e em runtime.
 * @returns {string}
 */
export function defaultApiUrl(onVercel = Boolean(process.env.VERCEL)) {
  return onVercel ? PRODUCTION_API_URL : TEST_API_URL;
}
