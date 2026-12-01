import { expect, test } from "@playwright/test";

import { seedLocationCookie } from "./helpers/session";

/**
 * Testes E2E de Responsividade (executados automaticamente em Desktop Chrome,
 * Mobile Chrome / Pixel 5 e Tablet 768x1024 via `playwright.config.ts`):
 * - Ausência de overflow horizontal indevido nas principais rotas
 * - Cabeçalho e modal de autenticação cabem na viewport
 * - Formulário de cadastro de restaurante acessível em telas pequenas e médias
 */
test.describe("Responsividade - Múltiplos Dispositivos", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedLocationCookie(context, baseURL!);
  });

  const publicRoutes = [
    { path: "/", label: "Home" },
    { path: "/cart", label: "Carrinho" },
    { path: "/restaurant-register", label: "Cadastro de Restaurante" },
    { path: "/restaurant-landing-page", label: "Landing de Restaurantes" },
  ];

  for (const route of publicRoutes) {
    test(`${route.label} (${route.path}) não gera overflow horizontal`, async ({
      page,
    }) => {
      await page.goto(route.path);
      await page.waitForLoadState("domcontentloaded");
      await expect(page.locator("body")).toBeVisible();

      // Aguarda estabilização de layout após hidratação
      await page.waitForTimeout(500);

      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));

      expect(
        metrics.scrollWidth,
        `Overflow horizontal em ${route.path} (scrollWidth=${metrics.scrollWidth}, innerWidth=${metrics.innerWidth})`,
      ).toBeLessThanOrEqual(metrics.innerWidth + 2);
    });
  }

  test("modal de autenticação abre e cabe integralmente na viewport", async ({
    page,
  }) => {
    await page.goto("/");
    const banner = page.getByRole("banner");
    await expect(banner).toBeVisible({ timeout: 15_000 });

    const loginBtn = banner.getByRole("button", { name: "Entrar" });
    await expect(loginBtn).toBeVisible();
    await loginBtn.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    const viewport = page.viewportSize();
    await expect(async () => {
      const box = await dialog.boundingBox();
      expect(box).not.toBeNull();
      if (viewport && box) {
        expect(box.width).toBeLessThanOrEqual(viewport.width + 1);
        expect(box.x).toBeGreaterThanOrEqual(-1);
      }
    }).toPass({ timeout: 5_000 });

    // Alterna para aba Registrar e garante que os campos principais estão visíveis
    await dialog.getByRole("tab", { name: "Registrar" }).click();
    await expect(dialog.locator("#name")).toBeVisible();
    await expect(dialog.locator("#emailRegister")).toBeVisible();
  });
});
