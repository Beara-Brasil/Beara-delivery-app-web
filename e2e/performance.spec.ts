import { expect, test } from "@playwright/test";

import { seedLocationCookie } from "./helpers/session";

/**
 * Testes E2E de Performance e Saúde de Carregamento:
 * - Valida Navigation Timing (DOMContentLoaded, loadEventEnd) e FCP nas rotas públicas
 * - Garante ausência de erros 4xx/5xx nos assets estáticos do Next (`/_next/static/`)
 * - Garante ausência de exceções não tratadas e tamanho razoável de DOM
 * - Mede navegação client-side entre rotas críticas
 *
 * Os limites são calibrados para tolerar tanto `next dev` local quanto `next start`
 * no pipeline CI (definido por `process.env.CI`).
 */
const IS_CI = Boolean(process.env.CI);
const MAX_DCL_MS = IS_CI ? 6_000 : 12_000;
const MAX_FCP_MS = IS_CI ? 4_500 : 10_000;
const MAX_DOM_NODES = 3_500;

test.describe("Performance e Saúde de Carregamento", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedLocationCookie(context, baseURL!);
  });

  const targetRoutes = [
    { path: "/", name: "Home" },
    { path: "/cart", name: "Carrinho" },
    { path: "/restaurant-register", name: "Cadastro de Restaurante" },
  ];

  for (const route of targetRoutes) {
    test(`${route.name} (${route.path}) carrega dentro do orçamento de performance e sem falha em assets`, async ({
      page,
    }) => {
      const failedStaticAssets: string[] = [];
      const pageErrors: string[] = [];

      page.on("pageerror", (error) => pageErrors.push(error.message));
      page.on("response", (response) => {
        const url = response.url();
        if (url.includes("/_next/static/") && response.status() >= 400) {
          failedStaticAssets.push(`${response.status()} ${url}`);
        }
      });

      await page.goto(route.path, { waitUntil: "load" });
      await expect(page.locator("body")).toBeVisible();

      const metrics = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0] as
          | PerformanceNavigationTiming
          | undefined;
        const fcpEntry = performance
          .getEntriesByType("paint")
          .find((entry) => entry.name === "first-contentful-paint");

        return {
          domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
          loadEventMs: nav ? Math.round(nav.loadEventEnd) : 0,
          fcpMs: fcpEntry ? Math.round(fcpEntry.startTime) : null,
          domNodes: document.querySelectorAll("*").length,
        };
      });

      expect(pageErrors).toEqual([]);
      expect(failedStaticAssets).toEqual([]);
      expect(
        metrics.domContentLoadedMs,
        `DOMContentLoaded alto em ${route.path}: ${metrics.domContentLoadedMs}ms`,
      ).toBeLessThan(MAX_DCL_MS);

      if (metrics.fcpMs !== null) {
        expect(
          metrics.fcpMs,
          `FCP alto em ${route.path}: ${metrics.fcpMs}ms`,
        ).toBeLessThan(MAX_FCP_MS);
      }

      expect(
        metrics.domNodes,
        `DOM excessivo em ${route.path}: ${metrics.domNodes} nós`,
      ).toBeLessThan(MAX_DOM_NODES);
    });
  }

  test("navegação entre Home e Carrinho conclui rapidamente sem erros", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("banner")).toBeVisible({ timeout: 15_000 });

    const startedAt = Date.now();
    await page.goto("/cart", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: /Seu carrinho/i }),
    ).toBeVisible({ timeout: 15_000 });
    const elapsedMs = Date.now() - startedAt;

    expect(elapsedMs).toBeLessThan(MAX_DCL_MS);
    expect(pageErrors).toEqual([]);
  });
});
