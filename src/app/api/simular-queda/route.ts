import { NextRequest, NextResponse } from "next/server";

import {
  OUTAGE_SIMULATION_COOKIE,
  isOutageSimulationAllowed,
} from "@/lib/outage-simulation";

export const dynamic = "force-dynamic";

/**
 * TEMPORÁRIO (PR 338), REMOVER ANTES DO MERGE.
 * `/api/simular-queda?ligar=1` liga a queda simulada neste navegador por 1 h;
 * `?ligar=0` desliga. Volta para a página inicial.
 */
export async function GET(request: NextRequest) {
  if (!isOutageSimulationAllowed()) {
    return new NextResponse(null, { status: 404 });
  }

  const turnOn = request.nextUrl.searchParams.get("ligar") === "1";
  const response = NextResponse.redirect(new URL("/", request.url));
  response.headers.set("Cache-Control", "no-store");

  if (turnOn) {
    response.cookies.set(OUTAGE_SIMULATION_COOKIE, "1", {
      path: "/",
      maxAge: 60 * 60,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
    });
  } else {
    response.cookies.delete(OUTAGE_SIMULATION_COOKIE);
  }
  return response;
}
