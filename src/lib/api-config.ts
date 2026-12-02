import { defaultApiUrl } from "@/lib/api-defaults.mjs";

/**
 * URL do NestJS. Usada SOMENTE server-side (route handlers, middleware).
 * O client fala com /api/proxy do próprio Next.
 *
 * Sem variável configurada: back de teste fora da Vercel e banco real na
 * Vercel (LDMF-557). `NEXT_PUBLIC_DEFAULT_API_URL` é calculada no build pelo
 * `next.config.mjs`; a última opção cobre o que roda sem build (testes).
 */
const rawUrl =
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_DEFAULT_API_URL ||
  defaultApiUrl();

export const API_BASE_URL = rawUrl.replace(/\/+$/, "");
