import { expect, test } from "@playwright/test";

import { seedLocationCookie } from "./helpers/session";

/**
 * Testes E2E de Acessibilidade (A11y):
 * - Atributo `lang` no <html> e landmarks semânticos (<header>, <main>)
 * - Imagens visíveis com atributo `alt`
 * - Botões visíveis com nome acessível (texto, aria-label ou title)
 * - Labels associados aos inputs em formulários críticos
 * - Navegação por teclado e fechamento via Escape no modal de autenticação
 */
test.describe("Acessibilidade (A11y)", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedLocationCookie(context, baseURL!);
  });

  const auditedRoutes = [
    { path: "/", name: "Home" },
    { path: "/cart", name: "Carrinho" },
    { path: "/restaurant-register", name: "Cadastro de Restaurante" },
  ];

  for (const route of auditedRoutes) {
    test(`${route.name} (${route.path}) mantém landmarks, atributo lang e imagens com alt`, async ({
      page,
    }) => {
      await page.goto(route.path);
      await expect(page.locator("body")).toBeVisible();
      await page.waitForTimeout(500);

      // 1. Idioma definido no documento
      const lang = await page.locator("html").getAttribute("lang");
      expect(lang && lang.trim().length > 0).toBe(true);

      // 2. Landmark <main> presente
      await expect(page.locator("main").first()).toBeVisible({
        timeout: 15_000,
      });

      // 3. Todas as imagens visíveis possuem atributo alt (mesmo vazio para decorativas)
      const imagesMissingAlt = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll("img"));
        return imgs
          .filter((img) => {
            const style = window.getComputedStyle(img);
            return style.display !== "none" && style.visibility !== "hidden";
          })
          .filter((img) => !img.hasAttribute("alt"))
          .map((img) => img.getAttribute("src") || "<sem-src>");
      });
      expect(
        imagesMissingAlt,
        `Imagens sem atributo alt em ${route.path}: ${imagesMissingAlt.join(", ")}`,
      ).toEqual([]);

      // 4. Nenhum botão visível e habilitado sem nome acessível
      const unnamedButtons = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll("button"));
        return buttons
          .filter((btn) => {
            const rect = btn.getBoundingClientRect();
            const style = window.getComputedStyle(btn);
            return (
              rect.width > 0 &&
              rect.height > 0 &&
              style.display !== "none" &&
              style.visibility !== "hidden" &&
              !btn.getAttribute("aria-hidden")
            );
          })
          .filter((btn) => {
            const text = (btn.textContent || "").trim();
            const ariaLabel = (btn.getAttribute("aria-label") || "").trim();
            const ariaLabelledBy = (
              btn.getAttribute("aria-labelledby") || ""
            ).trim();
            const title = (btn.getAttribute("title") || "").trim();
            const id = btn.getAttribute("id");
            const associatedLabel = id
              ? (
                  document.querySelector(`label[for="${CSS.escape(id)}"]`)
                    ?.textContent || ""
                ).trim()
              : "";
            return !text && !ariaLabel && !ariaLabelledBy && !title && !associatedLabel;
          })
          .map((btn) => btn.outerHTML.slice(0, 120));
      });
      expect(
        unnamedButtons,
        `Botões sem nome acessível em ${route.path}: ${unnamedButtons.join(" | ")}`,
      ).toEqual([]);
    });
  }

  test("modal de autenticação suporta foco via teclado, labels associados e fechamento por Escape", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Entrar" })
      .click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Inputs críticos acessíveis por label (getByLabel)
    await expect(dialog.getByLabel("Email", { exact: true })).toBeVisible();
    await expect(dialog.getByLabel("Senha", { exact: true })).toBeVisible();

    // Tab mantém foco dentro do diálogo (focus trap do Radix Dialog)
    await page.keyboard.press("Tab");
    const focusedInsideDialog = await page.evaluate(() => {
      const active = document.activeElement;
      const dialogEl = document.querySelector('[role="dialog"]');
      return Boolean(active && dialogEl && dialogEl.contains(active));
    });
    expect(focusedInsideDialog).toBe(true);

    // Escape fecha o modal
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden({ timeout: 5_000 });
  });

  test("formulário de cadastro de restaurante associa labels aos campos principais", async ({
    page,
  }) => {
    await page.goto("/restaurant-register");
    await expect(page.getByLabel(/Nome fantasia/i)).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByLabel(/Razão social/i)).toBeVisible();
    await expect(page.getByLabel(/CNPJ/i)).toBeVisible();
    await expect(page.getByLabel(/^E-?mail/i)).toBeVisible();
  });
});
