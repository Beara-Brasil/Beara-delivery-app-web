import { NextRequest, NextResponse } from "next/server";
import { COURIER_ENABLED } from "@/features/courier/config";
import { decodeJwt, isExpired } from "@/lib/jwt";
import { CLIENT_ROLES } from "@/utils/role-helpers";

const SESSION_COOKIE = "like_session";

/** Config central: rota nova entra aqui e já fica coberta. */
const PROTECTED: { prefix: string; roles?: string[]; guestAllowed?: boolean }[] = [
  // Pedidos do cliente logado: GET /order/customer/me é exclusivo de role
  // client no backend, então abrir esta rota pra outras roles não resolveria
  // nada — elas continuam usando o carrinho/checkout normalmente, só o
  // histórico de pedidos é que é uma tela de cliente de verdade.
  { prefix: "/orders", roles: [...CLIENT_ROLES] },
  { prefix: "/profile" },
  // Carrinho e checkout são exclusivos de quem pode comprar (clientes e visitantes sem login).
  { prefix: "/cart", roles: [...CLIENT_ROLES], guestAllowed: true },
  { prefix: "/checkout", roles: [...CLIENT_ROLES], guestAllowed: true },
  { prefix: "/menu-management", roles: ["owner", "admin", "manager"] },
  { prefix: "/category-management", roles: ["owner", "admin", "manager"] },
  { prefix: "/kitchen", roles: ["owner", "admin", "manager", "cook"] },
  { prefix: "/company-profile", roles: ["owner", "admin"] },
  {
    prefix: "/financial-management",
    roles: ["owner", "admin", "manager", "financial"],
  },
  { prefix: "/reports", roles: ["owner", "admin", "financial"] },
  { prefix: "/team-management", roles: ["owner", "admin", "manager"] },
  // So o entregador (LDMF-324): a gerencia nao pega entrega por esta tela.
  { prefix: "/delivery-dashboard", roles: ["delivery"] },
  // Atendimento do chat de suporte: só o atendente da plataforma.
  { prefix: "/support", roles: ["support"] },
  // Painel da plataforma. O back ainda exige admin sem vinculo com loja.
  { prefix: "/admin", roles: ["admin"] },
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Área do entregador desligada (LDMF-539): 404 para todo mundo, sem login
  // nem checagem de role. Reescreve para um caminho que não existe porque o
  // notFound() do layout sai com status 200 - o <Suspense> do layout raiz já
  // começou a responder. O notFound() do layout fica como segunda trava.
  if (
    !COURIER_ENABLED &&
    (pathname === "/delivery-dashboard" || pathname.startsWith("/delivery-dashboard/"))
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/_area-do-entregador-desligada";
    return NextResponse.rewrite(url);
  }

  const rule = PROTECTED.find(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`),
  );
  if (!rule) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const payload = token ? decodeJwt(token) : null;

  if (!payload || isExpired(payload)) {
    if (rule.guestAllowed) return NextResponse.next();

    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    url.searchParams.set("openAuth", "true");
    return NextResponse.redirect(url);
  }

  if (rule.roles && !rule.roles.includes(payload.role)) {
    const url = request.nextUrl.clone();
    url.pathname = "/unauthorized";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/orders/:path*",
    "/profile/:path*",
    "/cart/:path*",
    "/checkout/:path*",
    "/menu-management/:path*",
    "/category-management/:path*",
    "/kitchen/:path*",
    "/company-profile/:path*",
    "/financial-management/:path*",
    "/reports/:path*",
    "/team-management/:path*",
    "/delivery-dashboard/:path*",
    "/support/:path*",
    "/admin/:path*",
  ],
};
