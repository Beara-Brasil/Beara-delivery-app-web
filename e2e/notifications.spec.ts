import { expect, test } from "@playwright/test";

import {
  loginAsOwner,
  loginViaUI,
  seedLocationCookie,
} from "./helpers/session";
import {
  hasClientCredentials,
  hasOwnerCredentials,
} from "./helpers/test-config";

/**
 * Testes E2E do Sistema de Notificações (NotificationBell + notifications-store):
 * - Estado vazio no sino de notificações do cliente
 * - Badge de não lidas, leitura individual com navegação e "Marcar todas como lidas"
 * - Isolamento entre audiência de cliente (`customer`) e gestão (`management`)
 */
test.describe("Sistema de Notificações", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await seedLocationCookie(context, baseURL!);
  });

  test("cliente visualiza sino vazio, recebe notificações, marca como lida e limpa badge", async ({
    page,
  }) => {
    test.skip(
      !hasClientCredentials,
      "Defina E2E_CLIENT_EMAIL e E2E_CLIENT_PASSWORD para rodar.",
    );

    await loginViaUI(page);

    // 1. Limpa notificações para validar estado vazio
    await page.evaluate(() => {
      localStorage.removeItem("like-delivery-notifications");
    });
    await page.reload();

    const emptyBell = page.getByRole("button", { name: "Notificações" });
    await expect(emptyBell).toBeVisible({ timeout: 15_000 });
    await emptyBell.click();
    await expect(
      page.getByText("Nenhuma notificação por aqui."),
    ).toBeVisible();
    await page.keyboard.press("Escape");

    // 2. Injeta notificações da audiência do cliente vinculadas ao ID da conta logada
    await page.evaluate(() => {
      const authRaw = localStorage.getItem("auth-storage");
      const authParsed = authRaw ? JSON.parse(authRaw) : null;
      const userId: string = authParsed?.state?.user?.id ?? "__visitante__";
      const now = new Date().toISOString();

      const payload = {
        state: {
          byUser: {
            [userId]: [
              {
                id: "notif-client-1",
                audience: "customer",
                title: "Pedido #421 em preparo",
                body: "A cozinha já começou a preparar o seu pedido.",
                href: "/orders",
                orderId: "order-421",
                createdAt: now,
                read: false,
              },
              {
                id: "notif-client-2",
                audience: "customer",
                title: "Pedido #421 saiu para entrega",
                body: "Seu pedido está a caminho.",
                href: "/orders",
                orderId: "order-421",
                createdAt: now,
                read: false,
              },
              {
                // Notificação de gestão não deve aparecer no sino do cliente
                id: "notif-mgmt-hidden",
                audience: "management",
                title: "Alerta exclusivo da gestão",
                body: "Não deve aparecer na área do cliente.",
                createdAt: now,
                read: false,
              },
            ],
          },
        },
        version: 1,
      };
      localStorage.setItem(
        "like-delivery-notifications",
        JSON.stringify(payload),
      );
    });

    await page.reload();

    // Badge mostra 2 não lidas (ignorando a notificação de audiência management)
    const unreadBell = page.getByRole("button", {
      name: "Notificações (2 não lidas)",
    });
    await expect(unreadBell).toBeVisible({ timeout: 15_000 });
    await unreadBell.click();

    await expect(page.getByText("Pedido #421 em preparo")).toBeVisible();
    await expect(page.getByText("Pedido #421 saiu para entrega")).toBeVisible();
    await expect(page.getByText("Alerta exclusivo da gestão")).toHaveCount(0);

    // Marca todas como lidas e confirma que o contador desaparece
    await page
      .getByRole("button", { name: "Marcar todas como lidas" })
      .click();
    await expect(
      page.getByRole("button", { name: "Marcar todas como lidas" }),
    ).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Notificações", exact: true }),
    ).toBeVisible();

    // Clica na notificação com href -> navega para /orders
    await page.getByRole("button", { name: "Notificações", exact: true }).click();
    await page.getByText("Pedido #421 em preparo").click();
    await expect(page).toHaveURL(/\/orders/, { timeout: 15_000 });
  });

  test("gestão (Owner) visualiza notificações operacionais no painel administrativo", async ({
    page,
  }) => {
    test.skip(
      !hasOwnerCredentials,
      "Defina credenciais de proprietário para rodar.",
    );

    await loginAsOwner(page);
    await page.goto("/financial-management/dashboard");
    await expect(
      page.getByRole("heading", { name: "Dashboard" }).first(),
    ).toBeVisible({ timeout: 15_000 });

    await page.evaluate(() => {
      const authRaw = localStorage.getItem("auth-storage");
      const authParsed = authRaw ? JSON.parse(authRaw) : null;
      const userId: string = authParsed?.state?.user?.id ?? "__visitante__";
      const now = new Date().toISOString();

      localStorage.setItem(
        "like-delivery-notifications",
        JSON.stringify({
          state: {
            byUser: {
              [userId]: [
                {
                  id: "notif-owner-1",
                  audience: "management",
                  title: "Novo pedido #900",
                  body: "Um novo pedido chegou na cozinha.",
                  href: "/kitchen",
                  orderId: "order-900",
                  createdAt: now,
                  read: false,
                },
              ],
            },
          },
          version: 1,
        }),
      );
    });

    await page.reload();

    const mgmtBell = page.getByRole("button", {
      name: "Notificações (1 não lidas)",
    });
    await expect(mgmtBell).toBeVisible({ timeout: 15_000 });
    await mgmtBell.click();

    await expect(page.getByText("Novo pedido #900")).toBeVisible();
    await page.getByText("Novo pedido #900").click();

    // Clicar marca como lida e navega para o destino da notificação (/kitchen)
    await expect(page).toHaveURL(/\/kitchen/, { timeout: 30_000 });
  });
});
