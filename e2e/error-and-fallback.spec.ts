import { expect, test } from "@playwright/test";

import {
  addAvailableProductToCart,
  navigateFromCartToCheckout,
  openFirstRestaurant,
} from "./helpers/flow";
import { loginViaUI, seedLocationCookie } from "./helpers/session";
import { hasClientCredentials } from "./helpers/test-config";

/**
 * Testes E2E de Cenários de Erro, Fallback e Resiliência:
 * - Erro HTTP 500 no catálogo da home (não quebra a aplicação)
 * - Falha/aborto de rede ao carregar cardápio do restaurante
 * - Modo offline e recuperação ao voltar online
 * - Sessão expirada (HTTP 401)
 * - Falha 500 na finalização do pedido e no registro de pagamento no checkout
 */
test.describe("Cenários de Erro e Fallback", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedLocationCookie(context, baseURL!);
  });

  test("erro HTTP 500 no catálogo da home não gera exceção não tratada e mantém interface funcional", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.route("**/api/proxy/company**", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          success: false,
          message: "Internal Server Error",
        }),
      });
    });

    await page.goto("/");
    await expect(
      page.getByRole("banner").getByText("BearaDelivery"),
    ).toBeVisible({ timeout: 15_000 });

    // Aguarda a tentativa de carregamento e garante que não houve crash de React
    await page.waitForTimeout(1_500);
    expect(pageErrors).toEqual([]);
  });

  test("falha de conexão / timeout ao carregar restaurante mostra fallback sem quebrar", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.route("**/api/proxy/company/**", async (route) => {
      await route.abort("timedout");
    });

    await page.route("**/api/proxy/product/**", async (route) => {
      await route.abort("timedout");
    });

    await page.goto("/restaurant/restaurante-inexistente-e2e");
    await expect(page.locator("body")).toBeVisible();
    await page.waitForTimeout(1_500);
    expect(pageErrors).toEqual([]);
  });

  test("recuperação após queda de conexão (modo offline -> online)", async ({
    context,
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("banner").getByText("BearaDelivery"),
    ).toBeVisible({ timeout: 15_000 });

    // Simula queda de rede
    await context.setOffline(true);

    // Tentativa de navegação ou reload offline falha no nível de rede,
    // mas a aplicação deve se recuperar assim que a conexão voltar.
    await page.goto("/cart").catch(() => {});

    // Restaura conexão
    await context.setOffline(false);

    await page.goto("/cart");
    await expect(page).toHaveURL(/\/cart/, { timeout: 15_000 });
    await expect(page.getByRole("banner")).toBeVisible({ timeout: 15_000 });
  });

  test("sessão expirada (HTTP 401) solicita nova autenticação ao acessar rota protegida", async ({
    page,
  }) => {
    test.skip(
      !hasClientCredentials,
      "Defina E2E_CLIENT_EMAIL e E2E_CLIENT_PASSWORD para rodar.",
    );

    await loginViaUI(page);

    // Simula expiração de sessão removendo cookie de sessão e retornando não autenticado
    await page.context().clearCookies();
    await page.route("**/api/auth/session", async (route) => {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({
          authenticated: false,
          user: null,
          message: "Sessão expirada",
        }),
      });
    });

    await page.goto("/profile");
    await expect(page).toHaveURL("/", { timeout: 15_000 });
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 15_000 });
  });

  test("falha 500 ao finalizar pedido mantém cliente no checkout e exibe erro", async ({
    page,
  }) => {
    test.skip(
      !hasClientCredentials,
      "Defina E2E_CLIENT_EMAIL e E2E_CLIENT_PASSWORD para rodar.",
    );

    await loginViaUI(page);
    await openFirstRestaurant(page);
    await addAvailableProductToCart(page);
    await navigateFromCartToCheckout(page);

    await page.getByRole("button", { name: "Retirar no local" }).click();

    const nameInput = page.locator("#name");
    if (!(await nameInput.inputValue()).trim()) {
      await nameInput.fill("Cliente Erro E2E");
    }
    const phoneInput = page.locator("#phone");
    if (!(await phoneInput.inputValue()).trim()) {
      await phoneInput.fill("(11) 98765-4321");
    }
    const cpfInput = page.locator("#cpf");
    if (await cpfInput.isVisible().catch(() => false)) {
      if (!(await cpfInput.inputValue()).trim()) {
        await cpfInput.fill("52998224725");
      }
    }

    await page
      .getByRole("button", { name: "Continuar para pagamento" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Forma de pagamento" }),
    ).toBeVisible({ timeout: 10_000 });

    // Simula erro 500 no fechamento do pedido
    await page.route("**/api/proxy/auth/cpf", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
    });

    await page.route("**/api/proxy/order/*", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            success: false,
            message: "Falha temporária ao finalizar pedido.",
          }),
        });
        return;
      }
      await route.continue();
    });

    const payButton = page.getByRole("button", { name: /Pagar\s+R\$/i });
    await expect(payButton).toBeEnabled();
    await payButton.click();

    // Deve exibir feedback de erro e permanecer em /checkout para permitir nova tentativa
    await expect(
      page.getByText(/Falha temporária|Erro ao finalizar|Erro ao processar/i).first(),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page).toHaveURL(/\/checkout/);
    await expect(payButton).toBeEnabled({ timeout: 10_000 });
  });
});
