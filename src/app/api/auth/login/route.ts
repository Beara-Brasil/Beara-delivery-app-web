import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api-config";
import { decodeJwt } from "@/lib/jwt";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";
import { noStore } from "@/lib/no-store";
import { readJsonBody } from "@/lib/read-json-body";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const parsed = await readJsonBody(request);
  if (!parsed.ok) return parsed.response;
  const { body } = parsed;

  const upstream = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const result = await upstream.json().catch(() => null);
  const token: string | undefined = result?.data?.token;

  if (!upstream.ok || !token) {
    const msg = Array.isArray(result?.message)
      ? result.message[0]
      : typeof result?.message === "string"
        ? result.message
        : `Erro ${upstream.status}`;

    return noStore(NextResponse.json(
      { success: false, message: msg },
      { status: upstream.status || 500 },
    ));
  }

  const payload = decodeJwt(token);

  // Mesma forma do contrato antigo, mas SEM token.
  const response = NextResponse.json({
    success: true,
    data: {
      data: {
        user: {
          ...result.data.user,
          companyId: payload?.companyId ?? null,
        },
      },
    },
  });

  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return noStore(response);
}
