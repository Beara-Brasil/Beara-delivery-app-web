import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api-config";
import { getSessionToken, SESSION_COOKIE } from "@/lib/session";
import { noStore } from "@/lib/no-store";

export const dynamic = "force-dynamic";

/** Tempo máximo esperando o back invalidar o token. Sair nunca trava. */
const BACKEND_LOGOUT_TIMEOUT_MS = 3000;

/**
 * Invalida o token no back antes de apagar o cookie (LDMF-553).
 *
 * Só apagar o cookie deixava o token valendo até expirar (7 dias): quem
 * copiou o token antes continuava usando a conta. O `POST /auth/logout` do
 * back grava o `jti` do token como revogado, e o back recusa token revogado
 * em toda requisição. Se o back falhar ou demorar, o cookie é apagado do
 * mesmo jeito.
 */
async function revokeOnBackend(token: string): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(BACKEND_LOGOUT_TIMEOUT_MS),
    });
  } catch {
    // Back fora do ar ou lento: o cookie sai mesmo assim.
  }
}

export async function POST() {
  const token = await getSessionToken();
  if (token) await revokeOnBackend(token);

  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return noStore(response);
}
