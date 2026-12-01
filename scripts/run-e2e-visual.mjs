#!/usr/bin/env node
/**
 * Executa a suíte E2E do Playwright em modo visual (navegador aberto na tela,
 * 1 janela por vez, câmera lenta confortável para acompanhar cada clique e tela).
 *
 * Uso:
 *   pnpm test:e2e:visual                              # roda todos os testes (450ms/ação)
 *   pnpm test:e2e:visual --slowmo=700                 # mais devagar (700ms/ação)
 *   pnpm test:e2e:visual --slowmo=250                 # mais rápido (250ms/ação)
 *   pnpm test:e2e:visual e2e/customer-journey.spec.ts # apenas um arquivo
 *   pnpm test:e2e:visual --grep "Checkout"            # filtra por nome do teste
 *   pnpm test:e2e:visual --project=mobile-chrome      # roda no viewport mobile
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const rawArgs = process.argv.slice(2);
const envSlowMo = process.env.SLOW_MO ?? process.env.SLOWMO;
let slowMo = envSlowMo ? Number(envSlowMo) : 450;
const passthroughArgs = [];

for (let i = 0; i < rawArgs.length; i++) {
  const arg = rawArgs[i];
  if (arg.startsWith("--slowmo=")) {
    const parsed = Number(arg.slice("--slowmo=".length));
    if (!Number.isNaN(parsed) && parsed >= 0) slowMo = parsed;
    continue;
  }
  if (arg === "--slowmo" && rawArgs[i + 1]) {
    const parsed = Number(rawArgs[++i]);
    if (!Number.isNaN(parsed) && parsed >= 0) slowMo = parsed;
    continue;
  }
  if (arg === "--help" || arg === "-h") {
    console.log(`
Modo visual dos testes E2E (Playwright)

Uso:
  pnpm test:e2e:visual [opções] [arquivos...]

Opções:
  --slowmo=<ms>   Delay entre cada ação do navegador (padrão: 450ms)
                  Ex.: 250 (ágil), 450 (confortável), 700 (bem pausado)
  -h, --help      Mostra esta ajuda

Qualquer outra flag do Playwright (--grep, --project, nomes de specs, etc.)
é repassada automaticamente.
`);
    process.exit(0);
  }
  passthroughArgs.push(arg);
}

const hasReporterArg = passthroughArgs.some(
  (arg) => arg === "--reporter" || arg.startsWith("--reporter="),
);
const hasWorkersArg = passthroughArgs.some(
  (arg) => arg === "--workers" || arg.startsWith("--workers=") || arg === "-j",
);

const playwrightBin = path.join(
  rootDir,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "playwright.cmd" : "playwright",
);

const finalArgs = [
  "test",
  "--headed",
  ...(hasWorkersArg ? [] : ["--workers=1"]),
  ...(hasReporterArg ? [] : ["--reporter=list,html"]),
  ...passthroughArgs,
];

console.log(
  `\n🎬 Iniciando testes E2E em modo visual (SLOWMO=${slowMo}ms por ação)...`,
);
console.log(
  `   Dica: ajuste a velocidade com --slowmo=250 (mais rápido) ou --slowmo=700 (mais lento).\n`,
);

const child = spawn(playwrightBin, finalArgs, {
  cwd: rootDir,
  stdio: "inherit",
  env: {
    ...process.env,
    SLOW_MO: String(slowMo),
    SLOWMO: String(slowMo),
  },
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
