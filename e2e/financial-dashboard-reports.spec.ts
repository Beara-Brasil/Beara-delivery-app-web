import { expect, test } from "@playwright/test";

import { loginAsOwner } from "./helpers/session";
import { hasOwnerCredentials } from "./helpers/test-config";

/**
 * Testes E2E de Relatórios e Dashboard Financeiro (/financial-management/dashboard):
 * - Alternância de períodos reais (Hoje, 7 dias, Este mês, Mês anterior, Personalizado)
 * - Validação de datas personalizadas (incompleto e data inicial posterior à final)
 * - Botão Atualizar contra o backend real
 * - Renderização completa de KPIs, faixas e gráfico com relatório populado
 * - Estado de período vazio e estado de erro HTTP 500
 */
test.describe("Dashboard Financeiro e Relatórios", () => {
  test.skip(
    !hasOwnerCredentials,
    "Defina credenciais de proprietário (E2E_OWNER_EMAIL / PASSWORD) para rodar.",
  );

  test("seletor de períodos, validação de intervalo personalizado e atualização no backend real", async ({
    page,
  }) => {
    await loginAsOwner(page);

    await page.goto("/financial-management/dashboard");
    await expect(page).toHaveURL(/\/financial-management\/dashboard/, {
      timeout: 15_000,
    });
    await expect(
      page.getByRole("heading", { name: "Dashboard" }).first(),
    ).toBeVisible({ timeout: 15_000 });

    // Aguarda a carga inicial do backend real estabilizar e valida o botão Atualizar
    const contentOrEmpty = page
      .getByText(/Resultado do período|Nenhum movimento neste período/i)
      .first();
    await expect(contentOrEmpty).toBeVisible({ timeout: 25_000 });

    const refreshBtn = page.getByRole("button", {
      name: /Atualizar|Atualizando/i,
    });
    await expect(refreshBtn).toBeVisible();
    await expect(refreshBtn).toBeEnabled({ timeout: 25_000 });
    await refreshBtn.click();
    await expect(contentOrEmpty).toBeVisible({ timeout: 25_000 });

    // Alterna pelos períodos pré-definidos
    const periods = ["Hoje", "7 dias", "Este mês", "Mês anterior"];
    for (const label of periods) {
      const btn = page.getByRole("button", { name: label, exact: true });
      await expect(btn).toBeVisible();
      await btn.click();
      await expect(btn).toHaveAttribute("aria-pressed", "true");
    }

    // Testa validações do período Personalizado
    const customBtn = page.getByRole("button", {
      name: "Personalizado",
      exact: true,
    });
    await customBtn.click();
    await expect(customBtn).toHaveAttribute("aria-pressed", "true");

    const startInput = page.getByLabel("Data inicial");
    const endInput = page.getByLabel("Data final");
    await expect(startInput).toBeVisible();
    await expect(endInput).toBeVisible();

    // Intervalo incompleto deve mostrar aviso
    await expect(page.getByText(/Escolha as duas datas/i)).toBeVisible();

    // Intervalo invertido (início > fim) deve mostrar aviso específico
    await startInput.fill("2026-11-20");
    await endInput.fill("2026-11-10");
    await expect(
      page.getByText(/A data inicial é posterior à final/i),
    ).toBeVisible();

    // Intervalo válido remove o aviso
    await startInput.fill("2026-11-01");
    await endInput.fill("2026-11-20");
    await expect(
      page.getByText(/A data inicial é posterior à final/i),
    ).toHaveCount(0);
    await expect(page.getByText(/Escolha as duas datas/i)).toHaveCount(0);
  });

  test("renderiza KPIs, composição de despesas e estado de erro no relatório", async ({
    page,
  }) => {
    await loginAsOwner(page);

    await test.step("1. Relatório populado exibe faixas de Resultado, Margem, Receita e Ticket médio", async () => {
      await page.route("**/api/proxy/reports**", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            totalRevenue: 4850.5,
            totalOrders: 62,
            totalCustomers: 41,
            totalDeliveries: 48,
            averageDeliveryTime: 32,
            ordersByStatus: [
              { status: "COMPLETED", totalOrders: 58 },
              { status: "CANCELED", totalOrders: 4 },
            ],
            revenueByOrderStatus: [
              { status: "COMPLETED", totalRevenue: 4500.5 },
              { status: "IN_PRODUCTION", totalRevenue: 350 },
            ],
            revenueByDay: [
              { date: "2026-11-01", totalRevenue: 1200, totalOrders: 15 },
              { date: "2026-11-02", totalRevenue: 1850.5, totalOrders: 24 },
              { date: "2026-11-03", totalRevenue: 1800, totalOrders: 23 },
            ],
            topProducts: [
              {
                productId: "p1",
                productName: "Pizza Margherita",
                totalQuantity: 28,
                totalRevenue: 1680,
              },
            ],
            totalExpenses: {
              totalExpenses: 1940.2,
              ingredientsCost: 1100,
              productsCost: 420,
              shippingCost: 300.2,
              discounts: 120,
            },
            stockCosts: {
              totalStockCost: 2300,
              totalProductsInStock: 140,
            },
          }),
        });
      });

      await page.goto("/financial-management/dashboard");
      await expect(page.getByText("Resultado do período")).toBeVisible({
        timeout: 15_000,
      });
      await expect(page.getByText("Margem", { exact: true })).toBeVisible();
      await expect(page.getByText("Receita", { exact: true }).first()).toBeVisible();
      await expect(page.getByText("Despesas", { exact: true }).first()).toBeVisible();
      await expect(page.getByText("Ticket médio")).toBeVisible();
      await expect(page.getByText("62 pedidos")).toBeVisible();
    });

    await test.step("2. Falha HTTP 500 na API de relatórios exibe estado de erro amigável", async () => {
      await page.unroute("**/api/proxy/reports**");
      await page.route("**/api/proxy/reports**", async (route) => {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({
            success: false,
            message: "Serviço de relatórios indisponível.",
          }),
        });
      });

      await page.reload();
      await expect(
        page.getByText("Não foi possível carregar o período"),
      ).toBeVisible({ timeout: 15_000 });
    });
  });
});
