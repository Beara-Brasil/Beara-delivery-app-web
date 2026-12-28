import { describe, expect, it } from "vitest";

import { isBottomBarHidden } from "./bottom-bar-routes";

describe("isBottomBarHidden", () => {
  it.each([
    "/checkout",
    "/kitchen",
    "/delivery-dashboard",
    "/restaurant-landing-page",
    "/restaurant-register",
  ])(
    "esconde a barra de baixo em %s",
    (pathname) => expect(isBottomBarHidden(pathname)).toBe(true),
  );

  // "/restaurant/abc" é a loja vista pelo cliente: começa parecido com a
  // página de venda e o cadastro, e precisa continuar com a barra.
  it.each(["/", "/cart", "/orders", "/profile", "/restaurant/abc", "/financial-management/dashboard"])(
    "mostra em %s",
    (pathname) => expect(isBottomBarHidden(pathname)).toBe(false),
  );
});
