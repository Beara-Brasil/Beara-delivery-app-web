import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.PLAYWRIGHT_PORT ?? "3000";
const baseURL = `http://localhost:${PORT}`;
const rootDir = __dirname;
const E2E_API_URL =
  process.env.API_URL ?? "https://like-delivery-backend.onrender.com";
const rawSlowMo = process.env.SLOW_MO ?? process.env.SLOWMO;
const slowMo = rawSlowMo ? Number(rawSlowMo) : 0;

// Comando do webServer. Local, o default sobe o Next em dev (ver nota abaixo).
// No pipeline, E2E_WEBSERVER_CMD aponta pro build já gerado
// (`next start`), pra o E2E rodar contra o mesmo artefato que vai pra prod.
const webServerCommand =
  process.env.E2E_WEBSERVER_CMD ??
  `./node_modules/.bin/next dev --turbopack -p ${PORT}`;

export default defineConfig({
  testDir: path.resolve(rootDir, "./e2e"),
  globalSetup: path.resolve(rootDir, "./e2e/helpers/global-setup.ts"),
  // Em modo câmera lenta (SLOWMO > 0), aumenta o timeout proporcionalmente
  // para que testes longos não expirem apenas pelo delay visual entre ações.
  timeout: slowMo > 0 ? Math.max(120_000, 60_000 + slowMo * 120) : 60_000,
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    launchOptions: {
      slowMo,
    },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], baseURL },
    },
    {
      name: "mobile-chrome",
      testMatch: /responsive\.spec\.ts/,
      use: { ...devices["Pixel 5"], baseURL },
    },
    {
      name: "tablet-chrome",
      testMatch: /responsive\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
        isMobile: true,
        baseURL,
      },
    },
  ],
  webServer: {
    // Chama o binário do Next direto (não via `pnpm dev`): o pre-check de
    // dependências do pnpm neste monorepo dispara um install que trava numa
    // aprovação de build script pendente (unrs-resolver), derrubando o
    // webServer antes mesmo de subir o Next.
    command: webServerCommand,
    cwd: rootDir,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...process.env,
      API_URL: E2E_API_URL,
      NEXT_PUBLIC_API_URL: E2E_API_URL,
    },
  },
});
