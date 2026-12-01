/**
 * Contas de teste da PRODUÇÃO (LDMF-549).
 *
 * Nada de e-mail ou senha no código: o repositório é público.
 * - E-mail: montado a partir de E2E_SIGNUP_EMAIL, acrescentando "+e2e-<papel>"
 *   antes do @ (ou lido da variável própria, ex.: E2E_OWNER_EMAIL).
 * - Senha: a variável própria da conta (ex.: E2E_OWNER_PASSWORD) ou, sem ela,
 *   E2E_PASSWORD. Sem nenhuma das duas, a senha fica vazia e o teste que
 *   precisa de login pula. Nunca usa a senha padrão do `test-config.ts`.
 */

export const PROD_BASE_URL = (
  process.env.E2E_PROD_BASE_URL ?? "https://www.bearadelivery.com.br"
).replace(/\/+$/, "");

export const PROD_API_URL = "https://bearsystem.tech";

/** Nome das lojas de teste: padrão fácil de achar e apagar. */
export const STORE_1_NAME = "TESTE E2E Loja 1";
export const STORE_2_NAME = "TESTE E2E Loja 2";

/** Prefixo de tudo o que o teste cria (produtos, categorias, observações). */
export const E2E_PREFIX = "TESTE E2E";

export type ProdRole =
  | "owner"
  | "owner2"
  | "client"
  | "client2"
  | "manager"
  | "cook"
  | "financial";

const ROLE_ENV: Record<ProdRole, { email: string; password: string; tag: string }> = {
  owner: { email: "E2E_OWNER_EMAIL", password: "E2E_OWNER_PASSWORD", tag: "e2e-dono1" },
  owner2: { email: "E2E_OWNER2_EMAIL", password: "E2E_OWNER2_PASSWORD", tag: "e2e-dono2" },
  client: { email: "E2E_CLIENT_EMAIL", password: "E2E_CLIENT_PASSWORD", tag: "e2e-cliente1" },
  client2: { email: "E2E_CLIENT2_EMAIL", password: "E2E_CLIENT2_PASSWORD", tag: "e2e-cliente2" },
  manager: { email: "E2E_MANAGER_EMAIL", password: "E2E_MANAGER_PASSWORD", tag: "e2e-gerente" },
  cook: { email: "E2E_COOK_EMAIL", password: "E2E_COOK_PASSWORD", tag: "e2e-cozinha" },
  financial: {
    email: "E2E_FINANCIAL_EMAIL",
    password: "E2E_FINANCIAL_PASSWORD",
    tag: "e2e-financeiro",
  },
};

/** Acrescenta "+tag" antes do @ do e-mail base. Vazio se não houver base. */
export function aliasEmail(tag: string, base = process.env.E2E_SIGNUP_EMAIL ?? ""): string {
  const at = base.lastIndexOf("@");
  if (!base || at <= 0) return "";
  return `${base.slice(0, at)}+${tag}${base.slice(at)}`;
}

export function prodEmail(role: ProdRole): string {
  const env = ROLE_ENV[role];
  return process.env[env.email] || aliasEmail(env.tag);
}

export function prodPassword(role: ProdRole): string {
  const env = ROLE_ENV[role];
  return process.env[env.password] || process.env.E2E_PASSWORD || "";
}

export function hasProdAccount(role: ProdRole): boolean {
  return Boolean(prodEmail(role) && prodPassword(role));
}

/**
 * Esconde o e-mail em relatório/log: mostra só a tag depois do "+".
 * Ex.: "***+e2e-dono1@***".
 */
export function maskEmail(email: string): string {
  const match = email.match(/\+([^@]+)@/);
  return match ? `***+${match[1]}@***` : "***";
}

/**
 * Prepara as variáveis que os testes antigos leem (test-config.ts) para
 * apontarem para as contas da produção. Chamado pelo playwright.prod.config.ts
 * antes de qualquer teste carregar.
 *
 * Toda variável de senha recebe um valor (a senha real ou ""), para o `??` do
 * test-config.ts nunca cair no padrão escrito no código. Senha vazia = o teste
 * que precisa de login pula.
 */
export function applyProdAccountEnv(): void {
  process.env.E2E_TARGET = "prod";
  process.env.API_URL = PROD_API_URL;

  for (const role of Object.keys(ROLE_ENV) as ProdRole[]) {
    const env = ROLE_ENV[role];
    process.env[env.email] = prodEmail(role);
    process.env[env.password] = prodPassword(role);
  }

  // Entregador: área desligada (LDMF-539) e sem conta na produção.
  process.env.E2E_COURIER_EMAIL = "";
  process.env.E2E_COURIER_PASSWORD = "";

  // Coordenadas do cliente: centro de Caruaru (onde as lojas de teste ficam).
  process.env.E2E_SEED_LAT ??= "-8.2833";
  process.env.E2E_SEED_LNG ??= "-35.9761";
  process.env.E2E_SEED_CITY ??= "Caruaru";
}

export const isProdRun = (): boolean => process.env.E2E_TARGET === "prod";
