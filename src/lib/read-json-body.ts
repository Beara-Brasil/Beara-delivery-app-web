import { NextResponse } from "next/server";
import { noStore } from "@/lib/no-store";

type JsonBodyResult =
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; response: NextResponse };

function reject(status: number, message: string): JsonBodyResult {
  return {
    ok: false,
    response: noStore(NextResponse.json({ success: false, message }, { status })),
  };
}

/**
 * Lê o corpo JSON das rotas de login, cadastro e troca de senha (LDMF-554).
 *
 * - Exige `Content-Type: application/json` (415 se não for). Um formulário
 *   de outro site só consegue mandar `text/plain`, `form-urlencoded` ou
 *   `multipart` sem pedir permissão ao navegador; com `request.json()` direto,
 *   um `text/plain` montado como JSON logava a vítima na conta do atacante
 *   (login CSRF).
 * - Corpo que não é um objeto JSON responde 400, em vez de derrubar a rota
 *   com 500 (que ia para o Sentry).
 */
export async function readJsonBody(request: Request): Promise<JsonBodyResult> {
  const mediaType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (mediaType !== "application/json") {
    return reject(415, "Envie os dados como JSON.");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reject(400, "Dados inválidos.");
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return reject(400, "Dados inválidos.");
  }

  return { ok: true, body: body as Record<string, unknown> };
}
