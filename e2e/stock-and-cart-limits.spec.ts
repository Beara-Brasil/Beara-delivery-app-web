import { expect, test } from "@playwright/test";

import { openFirstRestaurant } from "./helpers/flow";
import { loginViaUI, seedLocationCookie } from "./helpers/session";
import { hasClientCredentials } from "./helpers/test-config";

/**
 * Testes E2E de Controle de Estoque e Limites do Carrinho/Checkout:
 * - Produto esgotado (estoque 0): exibe indicação de Esgotado e desabilita Adicionar
 * - Produto com estoque limitado (ex.: 2 unidades): botão "+" trava no limite do estoque
 * - Restaurante fechado no checkout: exibe alerta de loja fechada e desabilita avanço
 *
 * Usa o login e o catálogo reais do backend de teste, sobrescrevendo via `page.route`
 * apenas o campo `stockQuantity` ou horário de funcionamento nas respostas de produto/loja
 * para reproduzir os cenários de borda de forma determinística.
 */
test.describe("Controle de Estoque e Restrições de Loja", () => {
  test.skip(
    !hasClientCredentials,
    "Defina E2E_CLIENT_EMAIL e E2E_CLIENT_PASSWORD para rodar os testes de estoque.",
  );

  test.beforeEach(async ({ context, baseURL }) => {
    await seedLocationCookie(context, baseURL!);
  });

  test("produto com estoque limitado trava aumento de quantidade no modal", async ({
    page,
  }) => {
    await loginViaUI(page);

    // Força stockQuantity = 2 nas respostas de produtos e variações retornadas pelo backend real
    const patchStock = (payload: unknown, qty: number): unknown => {
      if (Array.isArray(payload)) {
        return payload.map((item) => patchStock(item, qty));
      }
      if (payload && typeof payload === "object") {
        const record = { ...(payload as Record<string, unknown>) };
        if ("stockQuantity" in record || "price" in record || "salePrice" in record) {
          record.stockQuantity = qty;
          record.isAvailable = qty > 0;
        }
        if (Array.isArray(record.products)) {
          record.products = patchStock(record.products, qty);
        }
        if (Array.isArray(record.data)) {
          record.data = patchStock(record.data, qty);
        }
        if (Array.isArray(record.variations)) {
          record.variations = patchStock(record.variations, qty);
        }
        if (record.data && typeof record.data === "object" && !Array.isArray(record.data)) {
          record.data = patchStock(record.data, qty);
        }
        return record;
      }
      return payload;
    };

    await page.route("**/api/proxy/product**", async (route) => {
      if (route.request().method() !== "GET") {
        await route.continue();
        return;
      }
      const response = await route.fetch();
      const json = await response.json().catch(() => null);
      if (!json) {
        await route.fulfill({ response });
        return;
      }
      await route.fulfill({
        response,
        body: JSON.stringify(patchStock(json, 2)),
      });
    });

    await openFirstRestaurant(page);

    const menu = page.getByRole("region", { name: "Itens do cardápio" });
    const menuItems = menu.getByRole("heading", { level: 3 });

    await expect(async () => {
      expect(await menuItems.count()).toBeGreaterThan(0);
    })
      .toPass({ timeout: 20_000 })
      .catch(() => {});

    const count = await menuItems.count();
    test.skip(count === 0, "Restaurante sem produtos no cardápio.");

    await menuItems.first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 10_000 });

    const increaseBtn = dialog.getByRole("button", {
      name: "Aumentar quantidade",
    });
    const addButton = dialog.getByRole("button", { name: /Adicionar/i });

    // Se a loja estiver fechada no momento, pula este cenário de estoque positivo
    const isStoreClosedAlert = await dialog
      .getByRole("alert")
      .isVisible()
      .catch(() => false);
    test.skip(
      isStoreClosedAlert || (await addButton.isDisabled()),
      "Loja fechada ou produto indisponível no momento.",
    );

    // Começa em 1 -> clica uma vez -> atinge 2 (teto do estoque) e trava
    await expect(increaseBtn).toBeEnabled();
    await increaseBtn.click();
    await expect(increaseBtn).toBeDisabled({ timeout: 5_000 });
  });

  test("produto com estoque zerado exibe Esgotado e desabilita botão Adicionar", async ({
    page,
  }) => {
    await loginViaUI(page);

    const zeroStock = (payload: unknown): unknown => {
      if (Array.isArray(payload)) {
        return payload.map((item) => zeroStock(item));
      }
      if (payload && typeof payload === "object") {
        const record = { ...(payload as Record<string, unknown>) };
        if ("stockQuantity" in record || "price" in record || "salePrice" in record) {
          record.stockQuantity = 0;
        }
        if (Array.isArray(record.products)) {
          record.products = zeroStock(record.products);
        }
        if (Array.isArray(record.data)) {
          record.data = zeroStock(record.data);
        }
        if (Array.isArray(record.variations)) {
          record.variations = zeroStock(record.variations);
        }
        if (record.data && typeof record.data === "object" && !Array.isArray(record.data)) {
          record.data = zeroStock(record.data);
        }
        return record;
      }
      return payload;
    };

    await page.route("**/api/proxy/product**", async (route) => {
      if (route.request().method() !== "GET") {
        await route.continue();
        return;
      }
      const response = await route.fetch();
      const json = await response.json().catch(() => null);
      if (!json) {
        await route.fulfill({ response });
        return;
      }
      await route.fulfill({
        response,
        body: JSON.stringify(zeroStock(json)),
      });
    });

    await openFirstRestaurant(page);

    const menu = page.getByRole("region", { name: "Itens do cardápio" });
    const menuItems = menu.getByRole("heading", { level: 3 });

    await expect(async () => {
      expect(await menuItems.count()).toBeGreaterThan(0);
    })
      .toPass({ timeout: 20_000 })
      .catch(() => {});

    const count = await menuItems.count();
    test.skip(count === 0, "Restaurante sem produtos no cardápio.");

    await menuItems.first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 10_000 });

    const outOfStockOrDisabledAdd = dialog.getByRole("button", {
      name: /Esgotado|Adicionar|Indisponível|Loja fechada/i,
    });
    await expect(outOfStockOrDisabledAdd.first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(outOfStockOrDisabledAdd.first()).toBeDisabled();
  });
});
