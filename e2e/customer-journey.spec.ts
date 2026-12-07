import { expect, test } from "@playwright/test";

import {
  addAvailableProductToCart,
  navigateFromCartToCheckout,
  openFirstRestaurant,
} from "./helpers/flow";
import { loginViaUI, seedLocationCookie } from "./helpers/session";
import { hasClientCredentials } from "./helpers/test-config";

/**
 * Jornada completa do cliente:
 * 1. Smoke real até o checkout (sem finalizar no backend de teste)
 * 2. Fluxo completo carrinho -> checkout (entrega/retirada, resumo expansível)
 *    -> pagamento (dinheiro com troco, validação de troco menor que o total,
 *    troca entre métodos) -> finalização segura (interceptando apenas o POST
 *    destrutivo de fechamento/pagamento para não poluir o banco real)
 * 3. Histórico de pedidos (/orders) e acompanhamento (/order-status)
 */
test.describe("Jornada do cliente", () => {
  test.skip(
    !hasClientCredentials,
    "Defina E2E_CLIENT_EMAIL e E2E_CLIENT_PASSWORD para rodar a jornada.",
  );

  test.beforeEach(async ({ context, baseURL }) => {
    await seedLocationCookie(context, baseURL!);
  });

  test("compra do cliente até o checkout", async ({ page }) => {
    await test.step("login", async () => {
      await loginViaUI(page);
    });

    await test.step("home lista restaurantes e abre o primeiro", async () => {
      await openFirstRestaurant(page);
    });

    await test.step("abrir produto e adicionar ao carrinho", async () => {
      await addAvailableProductToCart(page);
    });

    await test.step("carrinho com o item e ida pro checkout (sem finalizar)", async () => {
      await navigateFromCartToCheckout(page);
      // Checkout montou autenticado (não voltou pra home nem abriu login).
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("banner")).toBeVisible();
    });
  });

  test("checkout completo: entrega vs retirada, pagamento com troco e confirmação do pedido", async ({
    page,
  }) => {
    await test.step("1. Login e montagem do carrinho no backend real", async () => {
      await loginViaUI(page);
      await openFirstRestaurant(page);
      await addAvailableProductToCart(page);
      await navigateFromCartToCheckout(page);
    });

    await test.step("2. Expandir resumo do pedido e alternar Entrega / Retirar no local", async () => {
      const toggleDetails = page.getByRole("button", { name: "Ver detalhes" });
      await expect(toggleDetails).toBeVisible();
      await toggleDetails.click();
      await expect(
        page.getByRole("button", { name: "Ocultar detalhes" }),
      ).toBeVisible();
      await expect(page.getByText(/Taxa de entrega/i)).toBeVisible();
      await page.getByRole("button", { name: "Ocultar detalhes" }).click();

      // Alterna para Retirar no local para avançar independente de endereços salvos
      const pickupBtn = page.getByRole("button", { name: "Retirar no local" });
      await expect(pickupBtn).toBeVisible();
      await pickupBtn.click();
      await expect(
        page.getByRole("heading", { name: "Dados de contato" }),
      ).toBeVisible();

      // Garante campos obrigatórios preenchidos (nome, telefone e CPF se solicitado)
      const nameInput = page.locator("#name");
      if (!(await nameInput.inputValue()).trim()) {
        await nameInput.fill("Cliente Teste E2E");
      }

      const phoneInput = page.locator("#phone");
      if (!(await phoneInput.inputValue()).trim()) {
        await phoneInput.fill("(11) 98765-4321");
      }

      const cpfInput = page.locator("#cpf");
      if (await cpfInput.isVisible().catch(() => false)) {
        if (!(await cpfInput.inputValue()).trim()) {
          // CPF matematicamente válido para passar na validação local
          await cpfInput.fill("52998224725");
        }
      }
    });

    await test.step("3. Avançar para etapa de Pagamento e validar métodos + troco", async () => {
      const continueBtn = page.getByRole("button", {
        name: "Continuar para pagamento",
      });
      await expect(continueBtn).toBeEnabled();
      await continueBtn.click();

      await expect(
        page.getByRole("heading", { name: "Forma de pagamento" }),
      ).toBeVisible({ timeout: 10_000 });

      // Testa alternância entre métodos disponíveis
      const pixBtn = page.getByRole("button", { name: "Pix na entrega" });
      if (await pixBtn.isVisible().catch(() => false)) {
        await pixBtn.click();
        await expect(page.getByText("Pagamento no recebimento")).toBeVisible();
      }

      const creditBtn = page.getByRole("button", {
        name: "Crédito na maquininha",
      });
      if (await creditBtn.isVisible().catch(() => false)) {
        await creditBtn.click();
        await expect(page.getByText("Pagamento no recebimento")).toBeVisible();
      }

      // Seleciona Dinheiro e valida cálculo/erro de troco
      const cashBtn = page.getByRole("button", { name: "Dinheiro" });
      if (await cashBtn.isVisible().catch(() => false)) {
        await cashBtn.click();
        await expect(page.getByText("Precisa de troco?")).toBeVisible();

        await page.getByRole("button", { name: "Sim", exact: true }).click();
        const changeInput = page.locator("#changeAmount");
        await expect(changeInput).toBeVisible();

        // Valor inferior ao total deve exibir alerta de validação
        await changeInput.fill("0,01");
        await expect(
          page.getByText(/Valor menor que o total/i),
        ).toBeVisible();

        // Valor alto válido deve calcular e exibir o troco
        await changeInput.fill("9999,00");
        await expect(page.getByText(/Troco:\s*R\$/i)).toBeVisible();
      }
    });

    await test.step("4. Confirmar pedido (interceptando apenas o fechamento destrutivo)", async () => {
      let finishOrderCalled = false;
      let paymentCalled = false;

      // Evita alterar CPF ou gravar pedido/pagamento real no backend de dev
      await page.route("**/api/proxy/auth/cpf", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true }),
        });
      });

      await page.route("**/api/proxy/order/*", async (route) => {
        if (route.request().method() === "POST") {
          finishOrderCalled = true;
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              id: "e2e-order-confirmed-001",
              status: "ORDERED",
              totalValue: 49.9,
              orderNumber: "E2E-001",
            }),
          });
          return;
        }
        await route.continue();
      });

      await page.route("**/api/proxy/payment", async (route) => {
        if (route.request().method() === "POST") {
          paymentCalled = true;
          await route.fulfill({
            status: 201,
            contentType: "application/json",
            body: JSON.stringify({
              id: "e2e-payment-001",
              orderId: "e2e-order-confirmed-001",
              status: "PENDING",
            }),
          });
          return;
        }
        await route.continue();
      });

      const payButton = page.getByRole("button", { name: /Pagar\s+R\$/i });
      await expect(payButton).toBeVisible();
      await expect(payButton).toBeEnabled();
      await payButton.click();

      await expect(
        page.getByText("Pedido realizado com sucesso!"),
      ).toBeVisible({ timeout: 15_000 });
      await expect(page).toHaveURL(/\/(orders|order-status)/, {
        timeout: 15_000,
      });

      expect(finishOrderCalled).toBe(true);
      expect(paymentCalled).toBe(true);
    });
  });

  test("histórico de pedidos (/orders) e acompanhamento (/order-status)", async ({
    page,
  }) => {
    await test.step("1. Login e acesso à tela Meus Pedidos", async () => {
      await loginViaUI(page);
      await page.goto("/orders");
      await expect(page).toHaveURL(/\/orders/, { timeout: 15_000 });
      await expect(page.getByRole("banner")).toBeVisible();

      // Verifica que a página carregou (lista de pedidos ou estado vazio)
      const headingOrEmpty = page
        .getByRole("heading", { name: /Meus pedidos|Pedidos|Nenhum pedido/i })
        .first();
      await expect(headingOrEmpty).toBeVisible({ timeout: 15_000 });
    });

    await test.step("2. Validar renderização da tela de acompanhamento (/order-status)", async () => {
      const mockOrderId = "e2e-status-001";
      await page.route(`**/api/proxy/order/${mockOrderId}`, async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            id: mockOrderId,
            orderNumber: "9042",
            status: "IN_PRODUCTION",
            totalValue: 54.9,
            created_at: new Date().toISOString(),
            customer: {
              name: "Cliente Teste E2E",
              phone: "11987654321",
            },
            orderedItems: [
              {
                id: "item-1",
                quantity: 2,
                unitPrice: 27.45,
                product: { id: "prod-1", name: "Pizza Calabresa" },
              },
            ],
          }),
        });
      });

      await page.goto(`/order-status?orderId=${mockOrderId}`);
      await expect(
        page.getByRole("heading", { name: "Acompanhe seu pedido" }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText("Status do pedido")).toBeVisible();
      await expect(page.getByRole("heading", { name: "Entrega", exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Seu pedido", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Voltar para Meus pedidos" })).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Ver meus pedidos" }),
      ).toBeVisible();
    });
  });
});
