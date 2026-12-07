/**
 * Telas do cliente que mostram o menu lateral no PC (AppNavRail): as que usam
 * o MainHeader fixo no topo. Nelas o cabeçalho começa ao lado do menu e
 * esconde no PC o que o menu já tem (logo, hambúrguer, carrinho, pedidos);
 * telas sem esse cabeçalho (termos, cadastro de restaurante, página da loja)
 * não foram ajustadas para isso.
 *
 * As telas de gestão têm o menu lateral próprio (sidebar-menu-management), e
 * checkout, cozinha e entregador são telas focadas, sem navegação.
 */
const APP_RAIL_ROUTES = ["/cart", "/orders", "/order-status", "/profile", "/restaurant"];

export function hasAppRail(pathname: string): boolean {
  if (pathname === "/") return true;
  return APP_RAIL_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}
