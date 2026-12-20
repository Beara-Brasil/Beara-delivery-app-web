import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api-config";
import { SESSION_COOKIE } from "@/lib/session";
import {
  OUTAGE_SIMULATION_COOKIE,
  isOutageSimulationAllowed,
} from "@/lib/outage-simulation";

export const dynamic = "force-dynamic";

/**
 * Únicos cabeçalhos do navegador que seguem para o NestJS (LDMF-555).
 *
 * Antes passava tudo menos uma lista de bloqueio: `Referer` com o código do
 * Mercado Pago, `Origin`, `x-request-id` forjado... O back só lê
 * `authorization` (posto aqui, a partir do cookie), `user-agent` (prova de
 * aceite dos termos, `legal.utils.ts`) e o IP pelo `x-forwarded-for`, que na
 * Vercel é preenchido pela própria Vercel.
 */
const FORWARDED_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
  "user-agent",
  "x-forwarded-for",
];

/**
 * Tempo máximo esperando o back. Folga para o back de teste no Render, que
 * pode levar perto de 1 minuto para acordar. Passou disso, responde 504.
 */
const UPSTREAM_TIMEOUT_MS = 90_000;

/**
 * A resposta do proxy é lida por fetch, nunca aberta como página. Se alguém
 * abrir o link direto na barra, o navegador não roda script nem adivinha
 * outro tipo, mesmo que o back devolva HTML (LDMF-555).
 */
const NOT_A_PAGE_HEADERS: Record<string, string> = {
  "Content-Security-Policy": "default-src 'none'; sandbox",
  "X-Content-Type-Options": "nosniff",
};

function gatewayError(status: number, message: string, requestId: string) {
  return NextResponse.json(
    { message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "x-request-id": requestId,
        ...NOT_A_PAGE_HEADERS,
      },
    },
  );
}

/**
 * Sinal explícito do client: só injeta o Bearer se a chamada pediu auth.
 * SEM isso, todo request de um usuário logado vira autenticado - inclusive
 * chamadas pensadas pra ficar anônimas (ex: GET /company, que o NestJS
 * responde diferente se vier com token: tenta resolver pelo endereço do
 * usuário em vez do lat/lng da query, e quebra pra quem não tem endereço
 * salvo).
 */
async function handler(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const url = `${API_BASE_URL}/${path.join("/")}${request.nextUrl.search}`;

  const wantsAuth = request.headers.get("x-auth-required") === "1";
  const token = wantsAuth
    ? request.cookies.get(SESSION_COOKIE)?.value
    : undefined;

  // Id novo a cada chamada, para cruzar o log do back com o do front. O que
  // vier do navegador é descartado: não dá para forjar a atribuição.
  const requestId = crypto.randomUUID();

  // TEMPORÁRIO (PR 338), REMOVER ANTES DO MERGE: queda simulada no preview.
  if (
    isOutageSimulationAllowed() &&
    request.cookies.get(OUTAGE_SIMULATION_COOKIE)?.value === "1"
  ) {
    return gatewayError(502, "Não foi possível falar com o servidor.", requestId);
  }

  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("x-request-id", requestId);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: request.method,
      headers,
      // arrayBuffer preserva multipart/form-data com o boundary original
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return gatewayError(504, "O servidor demorou para responder.", requestId);
    }
    return gatewayError(502, "Não foi possível falar com o servidor.", requestId);
  }

  const responseHeaders = new Headers(NOT_A_PAGE_HEADERS);
  responseHeaders.set("x-request-id", requestId);
  const contentType = upstream.headers.get("content-type");
  if (contentType) responseHeaders.set("content-type", contentType);

  // GET sem token (wantsAuth=false, logo nada de Authorization foi enviado
  // upstream) não pode conter dado pessoal/específico de usuário - seguro
  // pro browser guardar por alguns segundos. Some caso o wantsAuth mude
  // de resposta pra resposta, corta o risco de vazar dado autenticado.
  //
  // `private`, não `public` (LDMF-348): com `public` o CDN da Vercel
  // guardava a resposta, e um PATCH não limpa esse cache. Com o
  // stale-while-revalidate, a tela ficava um salvamento atrás por até ~2 min
  // para todo mundo. O browser descarta a própria entrada depois de um
  // PATCH/POST na mesma URL, então só ele guardar não tem esse problema.
  if (request.method === "GET" && !wantsAuth && upstream.ok) {
    responseHeaders.set(
      "Cache-Control",
      "private, max-age=20, stale-while-revalidate=100",
    );
  } else {
    responseHeaders.set("Cache-Control", "no-store");
  }

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
