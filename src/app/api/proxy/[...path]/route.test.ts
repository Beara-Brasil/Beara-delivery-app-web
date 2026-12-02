import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, PATCH } from "./route";
import { SESSION_COOKIE } from "@/lib/session";

/**
 * Cache-Control do proxy (LDMF-348).
 *
 * - GET sem auth: `private`. Com `public` o CDN da Vercel guardava a
 *   resposta e a tela ficava um salvamento atrás depois de editar.
 * - GET com auth e qualquer outro caso: `no-store`. A chave do cache do CDN
 *   ignora o cookie e o X-Auth-Required: uma resposta autenticada guardada
 *   poderia ser servida para outra pessoa.
 */

const params = (path: string[]) => ({ params: Promise.resolve({ path }) });

function proxyRequest(
  method: string,
  { auth = false, cookie = true }: { auth?: boolean; cookie?: boolean } = {},
) {
  const headers = new Headers({ "content-type": "application/json" });
  if (auth) headers.set("x-auth-required", "1");
  if (cookie) headers.set("cookie", `${SESSION_COOKIE}=token-do-usuario`);
  return new NextRequest("http://localhost:3000/api/proxy/company/c1", {
    method,
    headers,
    body: method === "GET" ? undefined : JSON.stringify({ a: 1 }),
  });
}

const upstream = (status = 200) =>
  new Response(JSON.stringify({ id: "c1" }), {
    status,
    headers: { "content-type": "application/json" },
  });

describe("proxy - Cache-Control", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("GET sem auth: private (só o navegador guarda) e sem token no upstream", async () => {
    vi.mocked(fetch).mockResolvedValue(upstream());

    const res = await GET(proxyRequest("GET"), params(["company", "c1"]));

    const cacheControl = res.headers.get("Cache-Control") ?? "";
    expect(cacheControl).toBe("private, max-age=20, stale-while-revalidate=100");
    expect(cacheControl).not.toContain("public");
    // É isso que torna o cache seguro: o cookie do usuário não vira token.
    const sentHeaders = vi.mocked(fetch).mock.calls[0][1]?.headers as Headers;
    expect(sentHeaders.get("authorization")).toBeNull();
    expect(sentHeaders.get("cookie")).toBeNull();
  });

  it("GET com auth: no-store e token no upstream", async () => {
    vi.mocked(fetch).mockResolvedValue(upstream());

    const res = await GET(
      proxyRequest("GET", { auth: true }),
      params(["company", "staff"]),
    );

    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const sentHeaders = vi.mocked(fetch).mock.calls[0][1]?.headers as Headers;
    expect(sentHeaders.get("authorization")).toBe("Bearer token-do-usuario");
  });

  it("GET com auth sem sessão: no-store", async () => {
    vi.mocked(fetch).mockResolvedValue(upstream(401));

    const res = await GET(
      proxyRequest("GET", { auth: true, cookie: false }),
      params(["company", "staff"]),
    );

    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("GET sem auth com erro do back: no-store", async () => {
    vi.mocked(fetch).mockResolvedValue(upstream(404));

    const res = await GET(proxyRequest("GET"), params(["company", "x"]));

    expect(res.status).toBe(404);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("PATCH: no-store", async () => {
    vi.mocked(fetch).mockResolvedValue(upstream());

    const res = await PATCH(
      proxyRequest("PATCH", { auth: true }),
      params(["company", "c1"]),
    );

    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});

describe("proxy - cabeçalhos, id de requisição e tempo limite (LDMF-555)", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function browserRequest() {
    return new NextRequest("http://localhost:3000/api/proxy/company/c1", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        "accept-language": "pt-BR",
        "user-agent": "Navegador/1.0",
        "x-forwarded-for": "203.0.113.7",
        referer: "https://site/payment/oauth/callback?code=segredo",
        origin: "https://site",
        "x-request-id": "forjado",
        "x-qualquer-coisa": "1",
        cookie: `${SESSION_COOKIE}=token-do-usuario`,
      },
      body: JSON.stringify({ a: 1 }),
    });
  }

  it("só repassa os cabeçalhos que o back usa", async () => {
    vi.mocked(fetch).mockResolvedValue(upstream());

    await GET(browserRequest(), params(["company", "c1"]));

    const sent = vi.mocked(fetch).mock.calls[0][1]?.headers as Headers;
    expect(sent.get("content-type")).toBe("application/json");
    expect(sent.get("accept")).toBe("application/json");
    expect(sent.get("accept-language")).toBe("pt-BR");
    expect(sent.get("user-agent")).toBe("Navegador/1.0");
    expect(sent.get("x-forwarded-for")).toBe("203.0.113.7");
    expect(sent.get("referer")).toBeNull();
    expect(sent.get("origin")).toBeNull();
    expect(sent.get("x-qualquer-coisa")).toBeNull();
    expect(sent.get("cookie")).toBeNull();
  });

  it("gera um x-request-id novo, manda ao back e devolve na resposta", async () => {
    vi.mocked(fetch).mockResolvedValue(upstream());

    const res = await GET(browserRequest(), params(["company", "c1"]));

    const sent = vi.mocked(fetch).mock.calls[0][1]?.headers as Headers;
    const id = sent.get("x-request-id");
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(id).not.toBe("forjado");
    expect(res.headers.get("x-request-id")).toBe(id);
  });

  it("resposta não vira página com script, nem quando o back devolve HTML", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response("<script>alert(1)</script>", {
        headers: { "content-type": "text/html" },
      }),
    );

    const res = await GET(proxyRequest("GET"), params(["qualquer"]));

    expect(res.headers.get("content-security-policy")).toContain("sandbox");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("tem tempo limite e responde 504 quando o back não responde", async () => {
    vi.mocked(fetch).mockRejectedValue(
      new DOMException("The operation timed out.", "TimeoutError"),
    );

    const res = await GET(proxyRequest("GET"), params(["company", "c1"]));

    expect(vi.mocked(fetch).mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
    expect(res.status).toBe(504);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("falha de rede vira 502, não 500", async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError("fetch failed"));

    const res = await GET(proxyRequest("GET"), params(["company", "c1"]));

    expect(res.status).toBe(502);
  });
});
