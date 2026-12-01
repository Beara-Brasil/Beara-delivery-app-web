import { expect, test } from "@playwright/test";

import {
  addAvailableProductToCart,
  navigateFromCartToCheckout,
  openFirstRestaurant,
} from "./helpers/flow";
import { loginViaUI, seedLocationCookie } from "./helpers/session";
import { hasClientCredentials } from "./helpers/test-config";

/**
 * Testes E2E de Validações de Formulários:
 * - Login e recuperação de senha (AuthModal)
 * - Cadastro de cliente (força de senha, confirmação, data de nascimento, aceite de termos, conflito 409)
 * - Cadastro de restaurante (/restaurant-register)
 * - Checkout etapa 1 (campos obrigatórios de contato e endereço)
 */
test.describe("Validações de Formulários - Autenticação e Cadastro", () => {
  test("login exige campos preenchidos e abre fluxo de Esqueci minha senha", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Entrar" })
      .click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Sem preencher nada, o botão Entrar fica desabilitado
    const submitBtn = dialog.getByRole("button", { name: "Entrar" });
    await expect(submitBtn).toBeDisabled();

    // Preencher apenas e-mail mantém desabilitado
    await dialog.locator("#email").fill("cliente@teste.com");
    await expect(submitBtn).toBeDisabled();

    // Abre tela de recuperação de senha
    await dialog.getByRole("button", { name: "Esqueci minha senha" }).click();
    await expect(
      dialog.getByText(/Digite seu email|Esqueci|Recuperar|código/i).first(),
    ).toBeVisible({ timeout: 5_000 });
  });

  test("cadastro de cliente valida senha fraca, senhas divergentes, termos e erro 409 do servidor", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Entrar" })
      .click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("tab", { name: "Registrar" }).click();

    const submitBtn = dialog.getByRole("button", {
      name: /Criar conta|Cadastrar/i,
    });
    await expect(submitBtn).toBeDisabled();

    // Preenche dados básicos
    await dialog.locator("#name").fill("Cliente Validação E2E");
    await dialog.locator("#emailRegister").fill("validacao.e2e@bear.com");
    await dialog.locator("#phoneRegister").fill("(11) 98765-4321");

    const birthInput = dialog.locator("#birthDate");
    if (await birthInput.isVisible()) {
      // Menor de idade deve exibir erro de validação
      await birthInput.fill("10/05/2020");
      await expect(
        dialog.getByText(/18 anos|menor|idade|inválida/i).first(),
      ).toBeVisible();

      // Corrige para maior de idade
      await birthInput.fill("10/05/1995");
    }

    // Senha fraca -> exibe requisitos faltantes e mantém submit travado
    await dialog.locator("#passwordRegister").fill("abc");
    await expect(dialog.getByText(/Senha inválida, esperado:/i)).toBeVisible();
    await expect(submitBtn).toBeDisabled();

    // Senha forte, porém confirmação divergente
    await dialog.locator("#passwordRegister").fill("Teste@1234");
    await expect(dialog.getByText(/Senha válida/i)).toBeVisible();

    await dialog.locator("#confirmPassword").fill("Outra@1234");
    await expect(dialog.getByText("As senhas não coincidem")).toBeVisible();
    await expect(submitBtn).toBeDisabled();

    // Corrige confirmação, mas sem aceitar os termos ainda deve ficar desabilitado
    await dialog.locator("#confirmPassword").fill("Teste@1234");
    await expect(dialog.getByText(/Senhas coincidem/i)).toBeVisible();
    await expect(submitBtn).toBeDisabled();

    // Aceita os termos -> habilita envio
    await dialog.locator("#acceptTerms").click();
    await expect(submitBtn).toBeEnabled();

    // Simula conflito de e-mail já cadastrado (HTTP 409) no endpoint de criação de conta
    await page.route("**/api/proxy/user", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({
            success: false,
            message: "Este e-mail já está em uso.",
          }),
        });
        return;
      }
      await route.continue();
    });

    await submitBtn.click();
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByText(/já está em uso|erro|inválid/i).first(),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("cadastro de restaurante exige campos obrigatórios, senha forte e termos aceitos", async ({
    page,
  }) => {
    await page.goto("/restaurant-register");
    await expect(page).toHaveURL(/\/restaurant-register/, { timeout: 15_000 });

    const submitBtn = page.getByRole("button", {
      name: /Cadastrar restaurante|Cadastrar/i,
    });
    await expect(submitBtn).toBeVisible();
    await expect(submitBtn).toBeDisabled();

    await page.locator("#tradeName").fill("Restaurante Validação");
    await page.locator("#legalName").fill("Restaurante Validação LTDA");
    await page.locator("#cnpj").fill("12.345.678/0001-90");
    await page.locator("#email").fill("rest.validacao@bear.com");
    await page.locator("#phone").fill("(11) 98888-7777");

    // Senha fraca
    await page.locator("#password").fill("12345");
    await expect(
      page.getByText(/8 caracteres|maiúscula|minúscula|especial/i).first(),
    ).toBeVisible();
    await expect(submitBtn).toBeDisabled();

    // Senha forte + confirmação divergente
    await page.locator("#password").fill("Teste@1234");
    await page.locator("#confirmPassword").fill("Diferente@1234");
    await expect(page.getByText(/não coincidem/i)).toBeVisible();
    await expect(submitBtn).toBeDisabled();

    // Corrige confirmação + nascimento, ainda sem aceitar termos
    await page.locator("#confirmPassword").fill("Teste@1234");
    const birthDateInput = page.locator("#birthDate");
    if (await birthDateInput.isVisible()) {
      await birthDateInput.fill("10/08/1990");
    }
    await expect(submitBtn).toBeDisabled();

    // Marca termos -> botão habilita
    await page.locator("#acceptTerms").click();
    await expect(submitBtn).toBeEnabled();
  });
});

test.describe("Validações de Formulários - Checkout", () => {
  test.skip(
    !hasClientCredentials,
    "Defina E2E_CLIENT_EMAIL e E2E_CLIENT_PASSWORD para rodar validações de checkout.",
  );

  test.beforeEach(async ({ context, baseURL }) => {
    await seedLocationCookie(context, baseURL!);
  });

  test("checkout bloqueia avanço quando dados obrigatórios de contato estão vazios", async ({
    page,
  }) => {
    await loginViaUI(page);
    await openFirstRestaurant(page);
    await addAvailableProductToCart(page);
    await navigateFromCartToCheckout(page);

    // Alterna para retirada para focar na validação dos campos de contato
    await page.getByRole("button", { name: "Retirar no local" }).click();

    const nameInput = page.locator("#name");
    const phoneInput = page.locator("#phone");

    await nameInput.fill("");
    await phoneInput.fill("");

    await page
      .getByRole("button", { name: "Continuar para pagamento" })
      .click();

    // Deve permanecer na etapa 1 e marcar campos inválidos com aria-invalid
    await expect(nameInput).toHaveAttribute("aria-invalid", "true");
    await expect(phoneInput).toHaveAttribute("aria-invalid", "true");
    await expect(
      page.getByRole("heading", { name: "Forma de pagamento" }),
    ).toHaveCount(0);
  });
});
