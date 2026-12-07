import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * O "Sair" invalida o token no back antes de apagar o cookie (LDMF-553).
 * Sem isso, o token copiado antes do "Sair" seguia valendo por 7 dias.
 */

const getSessionToken = vi.fn();

vi.mock("@/lib/session", () => ({
  getSessionToken,
  SESSION_COOKIE: "like_session",
}));
vi.mock("@/lib/api-config", () => ({ API_BASE_URL: "https://back.test" }));

const { POST } = await import("./route");

describe("POST /api/auth/logout", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    getSessionToken.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("chama POST /auth/logout do back com o token da sessão", async () => {
    getSessionToken.mockResolvedValue("token-da-sessao");
    vi.mocked(fetch).mockResolvedValue(new Response("{}", { status: 200 }));

    await POST();

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe("https://back.test/auth/logout");
    expect(init).toMatchObject({
      method: "POST",
      headers: { Authorization: "Bearer token-da-sessao" },
    });
    // Tempo limite: sair nunca fica preso esperando o back.
    expect((init as RequestInit).signal).toBeInstanceOf(AbortSignal);
  });

  it("apaga o cookie de sessão e não deixa cache guardar a resposta", async () => {
    getSessionToken.mockResolvedValue("token-da-sessao");
    vi.mocked(fetch).mockResolvedValue(new Response("{}", { status: 200 }));

    const res = await POST();

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("like_session=");
    expect(cookie).toMatch(/Max-Age=0/i);
  });

  it("apaga o cookie mesmo se o back falhar", async () => {
    getSessionToken.mockResolvedValue("token-da-sessao");
    vi.mocked(fetch).mockRejectedValue(new TypeError("fetch failed"));

    const res = await POST();

    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toMatch(/Max-Age=0/i);
  });

  it("apaga o cookie mesmo se o back recusar o token", async () => {
    getSessionToken.mockResolvedValue("token-vencido");
    vi.mocked(fetch).mockResolvedValue(new Response("{}", { status: 401 }));

    const res = await POST();

    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toMatch(/Max-Age=0/i);
  });

  it("sem sessão não chama o back", async () => {
    getSessionToken.mockResolvedValue(null);

    const res = await POST();

    expect(fetch).not.toHaveBeenCalled();
    expect(res.status).toBe(200);
  });
});
