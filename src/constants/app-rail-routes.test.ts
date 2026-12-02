import { describe, expect, it } from "vitest";

import { hasAppRail } from "./app-rail-routes";

describe("hasAppRail", () => {
  it.each(["/", "/cart", "/orders", "/order-status", "/profile", "/restaurant/abc"])(
    "mostra o menu lateral em %s",
    (pathname) => expect(hasAppRail(pathname)).toBe(true),
  );

  it.each([
    "/checkout",
    "/kitchen",
    "/delivery-dashboard",
    "/menu-management",
    "/financial-management/dashboard",
    "/restaurant-landing-page",
    "/restaurant-register",
    "/legal",
  ])("não mostra em %s", (pathname) => expect(hasAppRail(pathname)).toBe(false));
});
