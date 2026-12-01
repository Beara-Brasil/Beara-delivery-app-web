import { afterEach, describe, expect, it, vi } from "vitest";
import {
  defaultApiUrl,
  PRODUCTION_API_URL,
  TEST_API_URL,
} from "./api-defaults.mjs";

/**
 * Sem variável configurada, o front não fala mais com o banco real fora da
 * Vercel (LDMF-557). A URL é lida quando o módulo carrega, então cada caso
 * recarrega o módulo com as variáveis do cenário.
 */

const ENV_KEYS = [
  "API_URL",
  "NEXT_PUBLIC_API_URL",
  "NEXT_PUBLIC_DEFAULT_API_URL",
  "VERCEL",
];

async function loadApiBaseUrl(env: Record<string, string>) {
  vi.resetModules();
  for (const key of ENV_KEYS) vi.stubEnv(key, env[key] ?? "");
  const { API_BASE_URL } = await import("./api-config");
  return API_BASE_URL;
}

describe("back padrão (LDMF-557)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("defaultApiUrl: back de teste fora da Vercel, banco real na Vercel", () => {
    expect(defaultApiUrl(false)).toBe(TEST_API_URL);
    expect(defaultApiUrl(true)).toBe(PRODUCTION_API_URL);
    expect(TEST_API_URL).not.toContain("bearsystem.tech");
  });

  it("sem nenhuma variável e fora da Vercel, usa o back de teste", async () => {
    expect(await loadApiBaseUrl({})).toBe(TEST_API_URL);
  });

  it("na Vercel sem variável, continua no banco real (nenhum deploy quebra)", async () => {
    expect(await loadApiBaseUrl({ VERCEL: "1" })).toBe(PRODUCTION_API_URL);
  });

  it("o padrão calculado no build vale quando não há API_URL", async () => {
    expect(
      await loadApiBaseUrl({ NEXT_PUBLIC_DEFAULT_API_URL: PRODUCTION_API_URL }),
    ).toBe(PRODUCTION_API_URL);
  });

  it("API_URL vence tudo e perde a barra do fim", async () => {
    expect(
      await loadApiBaseUrl({
        API_URL: "https://outro-back.test/",
        NEXT_PUBLIC_API_URL: "https://ignorado.test",
        VERCEL: "1",
      }),
    ).toBe("https://outro-back.test");
  });
});
