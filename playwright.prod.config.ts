import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

import { applyProdAccountEnv, PROD_BASE_URL } from "./e2e/helpers/prod-accounts";

/**
 * E2E contra a PRODUÇÃO (LDMF-549).
 *
 * Exceção autorizada só para essa tarefa: banco de produção zerado, antes do
 * lançamento. O dia a dia continua no `playwright.config.ts` (back de teste).
 *
 * - Não sobe servidor local: o navegador abre o site publicado.
 * - As contas vêm de E2E_SIGNUP_EMAIL (+e2e-...) e a senha de E2E_PASSWORD.
 *   Sem senha, os testes que precisam de login pulam: nunca cai na senha
 *   padrão do `test-config.ts`.
 *
 * Rodar: pnpm exec playwright test -c playwright.prod.config.ts
 */
applyProdAccountEnv();

const rootDir = __dirname;

export default defineConfig({
  testDir: path.resolve(rootDir, "./e2e"),
  globalSetup: path.resolve(rootDir, "./e2e/helpers/global-setup.ts"),
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report-prod", open: "never" }],
    ["json", { outputFile: "test-results-prod/resultado.json" }],
  ],
  outputDir: "test-results-prod",
  use: {
    baseURL: PROD_BASE_URL,
    trace: "off",
    screenshot: "only-on-failure",
    video: "off",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    launchOptions: {
      slowMo: process.env.SLOWMO ? Number(process.env.SLOWMO) : 0,
    },
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], baseURL: PROD_BASE_URL },
    },
    {
      // Fluxos principais também num celular (só os testes marcados @celular).
      name: "celular",
      grep: /@celular/,
      use: { ...devices["Pixel 7"], baseURL: PROD_BASE_URL },
    },
  ],
});
