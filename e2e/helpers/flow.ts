/**
 * Helpers reutilizáveis de navegação E2E contra o backend real de teste.
 *
 * Centraliza passos comuns (abrir restaurante do catálogo, abrir produto no
 * cardápio, adicionar item ao carrinho e chegar ao checkout) para evitar
 * duplicação entre os specs de jornada, estoque, validações e erros.
 */
import { expect, test, type Page } from "@playwright/test";

export interface AddProductOptions {
  /** Pula o teste caso nenhum restaurante ou produto elegível esteja disponível. */
  skipIfUnavailable?: boolean;
}

/**
 * Abre a home (assumindo cookie `userLocation` já semeado) e entra no primeiro
 * restaurante disponível no catálogo real.
 */
export async function openFirstRestaurant(
  page: Page,
  options: AddProductOptions = { skipIfUnavailable: true },
): Promise<boolean> {
  await page.goto("/");
  await expect(
    page.getByRole("banner").getByText("BearaDelivery"),
  ).toBeVisible();

  const restaurantCards = page.getByRole("button", {
    name: /Abrir cardapio de/i,
  });

  await expect(async () => {
    expect(await restaurantCards.count()).toBeGreaterThan(0);
  })
    .toPass({ timeout: 20_000 })
    .catch(() => {});

  const count = await restaurantCards.count();
  if (count === 0) {
    if (options.skipIfUnavailable) {
      test.skip(
        true,
        "Back de teste sem restaurante semeado na região da localização.",
      );
    }
    return false;
  }

  await restaurantCards.first().click();
  await expect(page).toHaveURL(/\/restaurant\/.+/, { timeout: 15_000 });
  return true;
}

/**
 * No cardápio do restaurante atual, abre o primeiro produto disponível (tentando
 * os primeiros itens caso algum esteja esgotado/indisponível) e adiciona ao carrinho.
 */
export async function addAvailableProductToCart(
  page: Page,
  options: AddProductOptions = { skipIfUnavailable: true },
): Promise<boolean> {
  const menu = page.getByRole("region", { name: "Itens do cardápio" });
  const menuItems = menu.getByRole("heading", { level: 3 });

  await expect(async () => {
    expect(await menuItems.count()).toBeGreaterThan(0);
  })
    .toPass({ timeout: 20_000 })
    .catch(() => {});

  const count = await menuItems.count();
  if (count === 0) {
    if (options.skipIfUnavailable) {
      test.skip(true, "Restaurante de teste sem produto disponível no cardápio.");
    }
    return false;
  }

  const maxAttempts = Math.min(count, 5);
  for (let i = 0; i < maxAttempts; i++) {
    await menuItems.nth(i).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible({ timeout: 10_000 });

    // Aguarda o carregamento das opções de customização, se houver
    await page.waitForTimeout(400);

    const addButton = dialog.getByRole("button", { name: /Adicionar/i });
    const isVisible = await addButton.isVisible().catch(() => false);
    const isDisabled = isVisible ? await addButton.isDisabled() : true;

    if (isVisible && !isDisabled) {
      await addButton.click();
      await expect(dialog).toBeHidden({ timeout: 15_000 });
      // Aguarda o POST em background do carrinho (use-cart-actions) persistir
      await page.waitForTimeout(2_000);
      return true;
    }

    // Fecha o modal e tenta o próximo produto
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden({ timeout: 5_000 });
  }

  if (options.skipIfUnavailable) {
    test.skip(
      true,
      "Nenhum produto com botão Adicionar habilitado (loja fechada ou itens esgotados).",
    );
  }
  return false;
}

/**
 * Vai do carrinho até a página `/checkout`, pulando o teste se a loja estiver
 * fechada ou o carrinho bloqueado no backend de teste.
 */
export async function navigateFromCartToCheckout(page: Page): Promise<void> {
  await page.goto("/cart");
  await expect(
    page.getByRole("heading", { name: "Seu carrinho" }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(
    page.getByRole("heading", { name: "Seu carrinho está vazio" }),
  ).toHaveCount(0, { timeout: 20_000 });

  const finalizar = page.getByRole("button", { name: "Finalizar pedido" });
  await expect(finalizar).toBeVisible({ timeout: 15_000 });

  const disabled = await finalizar.isDisabled();
  test.skip(
    disabled,
    "Loja fechada ou item esgotado: não é possível avançar ao checkout.",
  );

  await finalizar.click();
  await expect(page).toHaveURL(/\/checkout/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Checkout" })).toBeVisible({
    timeout: 15_000,
  });
}
