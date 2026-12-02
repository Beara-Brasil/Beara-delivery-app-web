// Testes da guarda do Claude Code (.claude/hooks/guarda.mjs).
// Rodar: node --test .claude/hooks/guarda.test.mjs
// Cada caso diz o que a guarda deve fazer: barrar (deny), perguntar (ask) ou deixar (null).

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decide } from "./guarda.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

// Projeto de mentira com git, para as regras que olham a branch atual.
// Ele tem um .env.local (vazio), como o computador de quem já configurou o back de teste.
const project = mkdtempSync(path.join(tmpdir(), "guarda-front-"));
execFileSync("git", ["init", "-q", "-b", "LDMF-1/teste"], { cwd: project });
writeFileSync(path.join(project, ".env.local"), "");
const env = { CLAUDE_PROJECT_DIR: project };

// Outro projeto, sem nenhum .env: quem subir o front aqui sem API_URL cai na produção.
const bare = mkdtempSync(path.join(tmpdir(), "guarda-front-sem-env-"));
execFileSync("git", ["init", "-q", "-b", "LDMF-1/teste"], { cwd: bare });

const run = (command, cwd, e) => decide({ tool_name: "Bash", tool_input: { command }, cwd }, e)?.decision ?? null;
const bash = (command, cwd = project) => run(command, cwd, env);
const file = (tool, file_path) => decide({ tool_name: tool, tool_input: { file_path }, cwd: project }, env)?.decision ?? null;

const cases = [
  // Segredos
  ["cat .env.local", "deny"],
  ["grep SENTRY .env.production", "deny"],
  ["cp .env /tmp/x", "deny"],
  ["printenv", "deny"],
  ["env | grep SENTRY", "deny"],
  ["cat .env.example", null],
  ["env TZ=America/Sao_Paulo pnpm test", null],
  ["vercel env pull .env.local", "deny"],
  ["vercel env pull", "ask"],

  // Produção
  ["vercel --prod", "deny"],
  ["npx vercel deploy --prod", "deny"],
  ["vercel promote https://x.vercel.app", "deny"],
  ["vercel env add API_URL production", "deny"],
  ["vercel env rm API_URL", "deny"],
  ["vercel", null],
  ["npx playwright test -c playwright.prod.config.ts", "ask"],
  ["E2E_PROD_BASE_URL=https://www.bearadelivery.com.br pnpm e2e", "ask"],
  ["curl https://bearsystem.tech/company", "ask"],
  ["API_URL=https://bearsystem.tech pnpm dev", "ask"],
  ["node scripts/x.mjs https://www.bearadelivery.com.br", "ask"],
  ["grep -rn bearsystem.tech src", null],
  ["git grep bearsystem.tech", null],
  ["curl https://like-delivery-backend.onrender.com/company", null],

  // Git e GitHub
  ["git push --force", "deny"],
  ["git push -f origin LDMF-1/teste", "deny"],
  ["git push --force-with-lease origin LDMF-1/teste", "deny"],
  ["git push origin +LDMF-1/teste", "deny"],
  ["git push origin dev", "deny"],
  ["git push origin prod", "deny"],
  ["git push origin HEAD:prod", "deny"],
  ["git push origin main", "deny"],
  ["git push -u origin LDMF-1/teste", null],
  ["git push", null],
  ["git push -u origin LDMF-1/teste && git checkout dev", null],
  ["git push origin LDMF-1/dev-tools", null],
  ["gh pr create --base dev", "ask"],
  ["gh pr merge 300", "ask"],
  ["gh pr view 300", null],
  ["git reset --hard origin/dev", "ask"],
  ["git clean -fd", "ask"],

  // Mensagens de commit e PR podem citar comandos perigosos sem rodá-los
  ['git commit -m "docs: explica por que vercel --prod e git push origin dev ficam barrados"', null],
  ["git commit -F - <<'EOF'\ndocs: cita rm -rf src e curl https://bearsystem.tech\nEOF", null],
  ['git commit -m "chore: x" && git push origin dev', "deny"],
  ['git commit -m "chore: não leia o .env"', "deny"],

  // Reescrever arquivos em massa
  ["pnpm lint", null],
  ["next lint --fix", "ask"],
  ["pnpm lint --fix", "ask"],
  ["npx eslint src --fix", "ask"],
  ["npx prettier --write src", "ask"],
  ["npx prettier --check src/app/page.tsx", null],

  // Apagar
  ["rm -rf node_modules", null],
  ["rm -rf .next coverage", null],
  ["rm -rf playwright-report test-results", null],
  ["rm -rf src/components", "ask"],
  ["rm -rf ./", "ask"],

  // Escrever arquivo pelo terminal pede confirmação
  ["echo x > src/app/nota.txt", "ask"],
  ["echo x >> README.md", "ask"],
  ["sed -i 's/a/b/' src/app/page.tsx", "ask"],
  ["tee docs/x.md < /tmp/a", "ask"],
  ["mv a.ts b.ts", "ask"],
  ["cp a.ts b.ts", "ask"],
  ["rm src/app/page.tsx", "ask"],
  ["git restore src/app/page.tsx", "ask"],
  ["git checkout -- src/app/page.tsx", "ask"],
  ["pnpm add zod", "ask"],
  ["pnpm remove zod", "ask"],
  ["npm install lodash", "ask"],
  ["pnpm install", null],
  ["pnpm install --frozen-lockfile", null],
  ["echo x > /tmp/saida.txt", null],
  ["pnpm build 2>&1 | tail -20", null],
  ["pnpm test > /dev/null", null],
  ["awk 'NF>1' src/app/page.tsx", null],
  ['node -e "const f = (a) => a"', null],
  ["sed -n 1,20p src/app/page.tsx", null],

  // As próprias travas e a automação, pelo terminal
  ["echo '{}' > .claude/settings.json", "deny"],
  ["sed -i 's/deny/allow/' .claude/settings.local.json", "deny"],
  ["rm .claude/hooks/guarda.mjs", "deny"],
  ["cp /tmp/x Jenkinsfile", "deny"],
  ["mv /tmp/ci.yml .github/workflows/ci.yml", "deny"],
  ["cat .claude/settings.json", null],
  ["cat Jenkinsfile", null],

  // Checagens do dia a dia passam
  ["pnpm build", null],
  ["pnpm test", null],
  ["TZ=America/Sao_Paulo pnpm test", null],
  ["pnpm test:e2e", null],
  ["node --test .claude/hooks/guarda.test.mjs", null],
  ["git status", null],
  ["git log --oneline -5", null],
  ["git diff origin/dev...HEAD", null],
  ["git merge --no-commit --no-ff origin/LDMF-2/outra", null],
  ["git merge --abort", null],
];

for (const [command, expected] of cases) {
  test(`${expected ?? "deixa"}: ${command.split("\n")[0]}`, () => {
    assert.equal(bash(command), expected);
  });
}

test("subir o front sem URL do back pergunta, porque ele cairia no banco real", () => {
  const empty = { CLAUDE_PROJECT_DIR: bare };
  assert.equal(run("pnpm dev", bare, empty), "ask");
  assert.equal(run("pnpm start", bare, empty), "ask");
  assert.equal(run("npx next dev -p 3001", bare, empty), "ask");
  assert.equal(run("API_URL=https://like-delivery-backend.onrender.com pnpm dev", bare, empty), null);
  assert.equal(run("pnpm dev", bare, { ...empty, API_URL: "https://like-delivery-backend.onrender.com" }), null);
  assert.equal(run("pnpm build", bare, empty), null);
  // Com um .env.local no projeto, a guarda não sabe para onde ele aponta e não pergunta.
  assert.equal(bash("pnpm dev"), null);
});

test("git push sem destino estando na dev ou na prod é barrado", () => {
  for (const branch of ["dev", "prod"]) {
    const repo = mkdtempSync(path.join(tmpdir(), `guarda-${branch}-`));
    execFileSync("git", ["init", "-q", "-b", branch], { cwd: repo });
    assert.equal(run("git push", repo, { CLAUDE_PROJECT_DIR: repo }), "deny");
    assert.equal(run("git push -u origin LDMF-1/teste", repo, { CLAUDE_PROJECT_DIR: repo }), null);
  }
});

test("ler e editar .env pelas ferramentas do Claude é barrado", () => {
  assert.equal(file("Read", path.join(project, ".env.local")), "deny");
  assert.equal(file("Read", path.join(project, ".env.example")), null);
  assert.equal(file("Edit", path.join(project, ".env.production")), "deny");
  assert.equal(file("Write", path.join(project, ".env.example")), null);
  const grep = (tool_input) => decide({ tool_name: "Grep", tool_input, cwd: project }, env)?.decision ?? null;
  assert.equal(grep({ pattern: "API_URL", path: ".env.local" }), "deny");
  assert.equal(grep({ pattern: "API_URL", glob: ".env*" }), "deny");
  assert.equal(grep({ pattern: "API_URL", path: "src" }), null);
  const glob = (pattern) => decide({ tool_name: "Glob", tool_input: { pattern }, cwd: project }, env)?.decision ?? null;
  assert.equal(glob(".env*"), "deny");
  assert.equal(glob("src/**/*.tsx"), null);
});

test("as travas, o Jenkinsfile e os workflows não são editados pelo Claude", () => {
  assert.equal(file("Edit", path.join(project, ".claude/settings.json")), "deny");
  assert.equal(file("Write", path.join(project, ".claude/settings.local.json")), "deny");
  assert.equal(file("Write", path.join(project, ".claude/hooks/guarda.mjs")), "deny");
  assert.equal(file("Edit", path.join(project, "Jenkinsfile")), "deny");
  assert.equal(file("Write", path.join(project, ".github/workflows/ci.yml")), "deny");
  assert.equal(file("Edit", path.join(project, ".github/pull_request_template.md")), null);
  assert.equal(file("Edit", path.join(project, ".claude/skills/token-saver/SKILL.md")), null);
  assert.equal(file("Edit", path.join(project, "src/app/page.tsx")), null);
  assert.equal(file("Edit", path.join(project, "next.config.mjs")), null);
});

test("ferramentas do GitHub sem terminal seguem as mesmas regras de git", () => {
  const gh = (name, tool_input = {}) =>
    decide({ tool_name: `mcp__github__${name}`, tool_input, cwd: project }, env)?.decision ?? null;
  assert.equal(gh("merge_pull_request", { pullNumber: 1 }), "deny");
  assert.equal(gh("push_files", { branch: "prod" }), "deny");
  assert.equal(gh("create_or_update_file", { branch: "dev" }), "deny");
  assert.equal(gh("delete_file", { branch: "refs/heads/prod" }), "deny");
  assert.equal(gh("update_ref", { ref: "dev" }), "deny");
  assert.equal(gh("push_files", { branch: "LDMF-1/teste" }), "ask");
  assert.equal(gh("create_pull_request", { base: "dev" }), "ask");
  assert.equal(gh("list_pull_requests"), null);
  assert.equal(gh("get_file_contents", { path: "README.md" }), null);
  assert.equal(decide({ tool_name: "mcp__memory__memory_list", tool_input: {}, cwd: project }, env), null);
});

test("o script responde no formato do Claude Code e não quebra com entrada ruim", () => {
  const script = path.join(here, "guarda.mjs");
  const exec = (input) => spawnSync("node", [script], { input, encoding: "utf8", env: { ...process.env, ...env } });

  const blocked = exec(JSON.stringify({ tool_name: "Bash", tool_input: { command: "git push origin prod" }, cwd: project }));
  assert.equal(blocked.status, 0);
  const out = JSON.parse(blocked.stdout);
  assert.equal(out.hookSpecificOutput.hookEventName, "PreToolUse");
  assert.equal(out.hookSpecificOutput.permissionDecision, "deny");
  assert.match(out.hookSpecificOutput.permissionDecisionReason, /travas\.md/);

  const allowed = exec(JSON.stringify({ tool_name: "Bash", tool_input: { command: "pnpm test" }, cwd: project }));
  assert.equal(allowed.status, 0);
  assert.equal(allowed.stdout, "");

  const broken = exec("isto não é json");
  assert.equal(broken.status, 0);
  assert.equal(broken.stdout, "");
});
