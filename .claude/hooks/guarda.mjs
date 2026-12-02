#!/usr/bin/env node
// Guarda do Claude Code no front do Beara Delivery.
// Roda antes de cada ferramenta (hook PreToolUse, ligado em .claude/settings.json)
// e barra o que pode vazar segredo, mexer na produção ou passar por cima do
// fluxo de PR, além de pedir confirmação antes de mudar arquivos pelo terminal.
// É a segunda camada: as regras deny e ask do settings.json são a primeira, e
// continuam valendo mesmo se alguém desligar os hooks na própria máquina.
// O que cada regra faz e por quê: docs/claude/travas.md.
//
// Saída: um JSON com a decisão ("deny" barra, "ask" pede confirmação da pessoa).
// Sem decisão, o hook não escreve nada e a ferramenta segue o fluxo normal.
// Se a entrada vier quebrada, o hook não decide nada (não trava a sessão).

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const DOC = "docs/claude/travas.md";

// Branches que só recebem mudança por PR. A main não existe neste repositório,
// mas o Jenkinsfile ainda fala dela; fica barrada para ninguém criá-la por envio.
const PROTECTED_BRANCHES = ["dev", "prod", "main"];
const PROTECTED_BRANCH_RE = /\s(\S+:)?(refs\/heads\/)?(dev|prod|main)(\s|$)/;

// Endereços da produção: o back real (banco de clientes) e o site publicado.
const PROD_HOSTS = /\b(bearsystem\.tech|bearadelivery\.com\.br)\b/;

// Arquivos .env com segredo. O .env.example só tem nomes e pode ser lido.
function isSecretEnvFile(filePath) {
  const base = path.basename(String(filePath || ""));
  return /^\.env(\..+)?$/.test(base) && base !== ".env.example";
}

// Menções a um arquivo .env dentro de um comando de terminal.
function mentionsSecretEnv(command) {
  const re = /(^|[\s'"=:/<>|;(&])\.env(\.[\w.-]+)?(?=$|[\s'";|&)<>])/g;
  let m;
  while ((m = re.exec(command))) {
    const name = ".env" + (m[2] || "");
    if (name !== ".env.example") return true;
  }
  return false;
}

// Branch em que a pessoa está, para barrar "git push" sem destino estando
// numa branch protegida. Usa symbolic-ref porque ele funciona também num
// repositório sem nenhum commit; fora de um repositório devolve vazio.
function currentBranch(cwd) {
  try {
    return execFileSync("git", ["symbolic-ref", "--short", "HEAD"], {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

// Toda mensagem aponta para a doc, para a pessoa entender o motivo da trava.
const deny = (reason) => ({ decision: "deny", reason: `${reason} (veja ${DOC})` });
const ask = (reason) => ({ decision: "ask", reason: `${reason} (veja ${DOC})` });

// Arquivos das próprias travas e da automação (Jenkins, GitHub): só uma pessoa muda.
const PROTECTED = /(^|[\s'"=/])(\.claude\/settings(\.local)?\.json|\.claude\/hooks\b|\.github\/workflows\b|Jenkinsfile\b)/;
const isProtectedRel = (rel) =>
  /^\.claude\/settings(\.local)?\.json$/.test(rel) ||
  rel.startsWith(".claude/hooks/") ||
  rel.startsWith(".github/workflows/") ||
  rel === "Jenkinsfile";

// Destinos de escrita que não mudam o projeto: arquivos temporários e /dev/null.
const harmlessTarget = (t) => /^['"]?(\/tmp\/|\/dev\/|&\d)/.test(t);

// Separa um comando encadeado nos trechos que o terminal roda um a um.
function segments(command) {
  return command
    .split(/&&|\|\||;|\||\n/)
    .map((x) => x.trim())
    .filter(Boolean);
}

// Tira o texto entre aspas (ex.: awk 'NF>1', node -e "a => b"), que não é
// redirecionamento nem comando.
const withoutQuotes = (command) => command.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, "''");

// Diz se um comando de terminal escreve ou apaga arquivo (redirecionamento,
// sed -i, tee, mv, cp, touch, git apply, instalar pacote...). Usado para pedir
// confirmação: a regra geral é sugerir e confirmar antes de mudar qualquer coisa.
function writesFiles(command) {
  const cleaned = withoutQuotes(command).replace(/\d?>&\d|&>\s*\/dev\/null|\d?>\s*\/dev\/null/g, " ");
  const re = /(?:^|[^<>=-])>>?\s*([^\s;&|>]+)/g;
  let m;
  while ((m = re.exec(cleaned))) {
    if (!harmlessTarget(m[1])) return true;
  }
  for (const seg of segments(cleaned)) {
    const words = seg.split(/\s+/);
    if (/^(sed|perl)$/.test(words[0]) && words.some((w) => /^-[a-zA-Z]*i/.test(w))) return true;
    if (words[0] === "tee" && words.slice(1).some((w) => !w.startsWith("-") && !harmlessTarget(w))) return true;
    if (/^(mv|cp|touch|truncate|ln|chmod|chown|dd|patch|install)$/.test(words[0])) return true;
    if (words[0] === "rm" && !words.some((w) => /^-[a-zA-Z]*r/.test(w))) return true;
    if (/^git\s+(apply|restore|rm|mv)\b|^git\s+checkout\s+(\S+\s+)?--\s|^git\s+stash\s+(pop|apply)\b/.test(seg)) return true;
    if (/^(pnpm|npm|yarn)\s+(add|remove|rm|uninstall|update|up|upgrade)\b/.test(seg)) return true;
    if (/^npm\s+(install|i)\s+[^-\s]/.test(seg)) return true;
  }
  return false;
}

// Subir o front no computador (next dev / next start) sem nenhuma URL do back
// faz ele falar com bearsystem.tech, que é o banco real (docs/primeiros-passos.md).
// A guarda só pergunta quando não acha a configuração em lugar nenhum: nem no
// comando, nem no ambiente, nem num arquivo .env do projeto (que ela não lê,
// só confere se existe).
const ENV_FILES = [".env", ".env.local", ".env.development", ".env.development.local"];
function startsFrontWithoutApi(command, ctx) {
  const starts = segments(command).some((seg) =>
    /^(\S+=\S+\s+)*((pnpm|npm|yarn)\s+(run\s+)?(dev|start)|(pnpm\s+|npx\s+|\.\/node_modules\/\.bin\/)?next\s+(dev|start))\b/.test(seg),
  );
  if (!starts) return false;
  if (/\b(NEXT_PUBLIC_)?API_URL=/.test(command)) return false;
  if (ctx.env.API_URL || ctx.env.NEXT_PUBLIC_API_URL) return false;
  return !ENV_FILES.some((f) => existsSync(path.join(ctx.projectDir, f)));
}

// O endereço da produção aparece num comando que roda algo (curl, node,
// pnpm...). Buscar o endereço no código (grep, git grep, cat) não conta.
const READ_ONLY = /^(grep|rg|egrep|git|cat|head|tail|sed|awk|less|more|echo|find|ls|wc|diff)$/;
function callsProduction(command) {
  return segments(command).some((seg) => {
    if (!PROD_HOSTS.test(seg)) return false;
    // "API_URL=https://bearsystem.tech pnpm dev": a variável já aponta para a produção.
    const envPrefix = /^(\S+=\S+\s+)+/;
    if (envPrefix.test(seg)) return true;
    return !READ_ONLY.test(seg.split(/\s+/)[0]);
  });
}

// Cada regra recebe o comando e devolve uma decisão ou nada.
// A ordem importa: vale a primeira regra que bater. Por isso as que barram
// (deny) vêm antes das que só pedem confirmação (ask), e a regra geral de
// escrita em arquivo fica por último.
const bashRules = [
  // Segredos
  (c) =>
    mentionsSecretEnv(c) &&
    deny("Arquivo .env tem segredos de verdade. Use o .env.example para saber os nomes das variáveis"),
  (c) =>
    /(^|[\s;&|(])(printenv|env)\s*($|[;&|)>])/.test(c) &&
    deny("Listar todas as variáveis de ambiente pode mostrar segredos. Consulte uma variável pelo nome, sem mostrar o valor"),
  (c) =>
    /\bvercel\s+env\s+pull\b/.test(c) &&
    ask("Isto baixa os segredos da Vercel para um arquivo .env no computador. Confirme que é isso mesmo"),

  // Produção
  (c) =>
    /\bvercel\b[^;&|]*(--prod\b|\s(promote|rollback|alias)\b|\senv\s+(add|rm|remove)\b|\sremove\b)/.test(c) &&
    deny("Isto publica, troca ou muda a configuração da produção na Vercel. Só uma pessoa faz isso"),
  (c) =>
    /playwright\.prod\.config|\bE2E_PROD_/.test(c) &&
    ask("Isto roda os testes automáticos contra a produção, com dados reais. Só com o ok explícito da pessoa"),
  (c) =>
    callsProduction(c) &&
    ask("Este comando fala com a produção (bearsystem.tech é o banco real). Confirme, ou use o back de teste"),
  (c, ctx) =>
    startsFrontWithoutApi(c, ctx) &&
    ask("Sem API_URL configurada, o front fala com bearsystem.tech, o banco real. Aponte para o back de teste ou confirme"),

  // Git e GitHub. Cada trecho do comando (separado por && ; | ou quebra de
  // linha) é olhado sozinho, para "git push && git checkout dev" não contar
  // como envio para a dev.
  (c, ctx) => {
    for (const seg of segments(c)) {
      if (!/\bgit\s+push\b/.test(seg)) continue;
      if (/\s--force(-with-lease)?\b|\s-[a-zA-Z]*f\b|\s\+\S/.test(seg)) {
        return deny("Envio forçado substitui o que está no GitHub e pode sumir com trabalho de outra pessoa");
      }
      if (PROTECTED_BRANCH_RE.test(seg)) {
        return deny("dev e prod só recebem mudança por PR. Envie a sua branch LDMF-... e peça o PR à pessoa");
      }
      const explicitRef = /\bgit\s+push\s+(-\S+\s+)*\S+\s+[^-\s]/.test(seg);
      const branch = explicitRef ? "" : currentBranch(ctx.cwd);
      if (PROTECTED_BRANCHES.includes(branch)) {
        return deny(`Você está na branch ${branch}, que só recebe mudança por PR. Crie uma branch LDMF-.../descricao`);
      }
    }
    return null;
  },
  (c) => /\bgh\s+pr\s+(create|merge)\b/.test(c) && ask("PR só se abre ou se junta com o ok explícito da pessoa"),
  (c) => /\bgit\s+(reset\s+--hard|clean\s+-[a-zA-Z]*f)/.test(c) && ask("Isto descarta mudanças locais sem volta"),

  // Comandos que reescrevem muitos arquivos de uma vez
  (c) =>
    /\b(next|eslint)\b[^;&|]*--fix\b|\b(pnpm|npm)\s+(run\s+)?lint\b[^;&|]*--fix\b|\bprettier\b[^;&|]*--write/.test(c) &&
    ask("Este comando reescreve arquivos sozinho. Prefira só checar (next lint sem --fix, prettier --check)"),

  // Apagar em massa
  (c) => {
    const m = c.match(/\brm\s+-[a-zA-Z]*r[a-zA-Z]*\s+(.+)/);
    if (!m) return null;
    const targets = m[1].split(/[;&|]/)[0].trim().split(/\s+/);
    const safe = targets.every((t) =>
      /^(\.\/)?(node_modules|\.next|coverage|playwright-report|test-results|blob-report)\/?$/.test(t),
    );
    return safe ? null : ask("Apagar pastas inteiras não tem volta. Confirme o que vai ser apagado");
  },

  // As próprias travas e a automação: o Claude não muda, nem pelo terminal
  (c) =>
    PROTECTED.test(c) &&
    writesFiles(c) &&
    deny("As travas do Claude (.claude/settings, .claude/hooks), o Jenkinsfile e os workflows do GitHub só são mudados por uma pessoa"),

  // Regra geral: qualquer outra escrita em arquivo pelo terminal pede confirmação
  (c) => writesFiles(c) && ask("Este comando muda arquivos. Mostre o que vai mudar e confirme antes"),
];

// Commit, tag, PR e issue levam texto livre (a mensagem), que pode citar um
// comando perigoso sem rodá-lo. Nesses comandos, o texto entre aspas e o
// conteúdo de heredoc saem antes da checagem; o resto do comando continua
// sendo olhado (por exemplo, um "&& git push --force" no fim).
function withoutMessages(command) {
  if (!/^\s*(git\s+(commit|tag)|gh\s+(pr|issue|release)\s)/.test(command)) return command;
  return command
    .replace(/<<-?\s*['"]?(\w+)['"]?[\s\S]*?\n\s*\1\b/g, " ")
    .replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '""');
}

// Confere um comando de terminal. O .env é olhado antes de tirar as mensagens
// de commit e PR: um segredo não pode sair nem dentro de uma mensagem.
function checkBash(command, ctx) {
  const secret = bashRules[0](command, ctx);
  if (secret) return secret;
  command = withoutMessages(command);
  for (const rule of bashRules) {
    const result = rule(command, ctx);
    if (result) return result;
  }
  return null;
}

// Confere edição de arquivo pelas ferramentas do Claude (Edit, Write...).
// O caminho é comparado a partir da raiz do projeto (CLAUDE_PROJECT_DIR).
// Editar arquivo comum não passa por aqui: quem pede confirmação é a regra
// "ask" do settings.json.
function checkFileWrite(filePath, ctx) {
  if (!filePath) return null;
  const abs = path.resolve(ctx.cwd, filePath);
  const rel = path.relative(ctx.projectDir, abs).split(path.sep).join("/");

  if (isSecretEnvFile(abs)) return deny("Arquivos .env têm segredos e não são editados pelo Claude");
  if (isProtectedRel(rel)) {
    return deny("As travas do Claude (.claude/settings, .claude/hooks), o Jenkinsfile e os workflows do GitHub só são mudados por uma pessoa");
  }
  return null;
}

// Ferramentas do GitHub que o Claude usa direto, sem passar pelo terminal
// (servidor MCP do GitHub). Sem esta checagem, elas pulariam as regras de git.
function checkGithubTool(tool, ti) {
  if (!/github/i.test(tool)) return null;
  const action = tool.split("__").pop();
  const branch = String(ti.branch || ti.ref || "").replace(/^refs\/heads\//, "");
  const protectedBranch = PROTECTED_BRANCHES.includes(branch);
  if (action === "merge_pull_request") {
    return deny("Juntar PR é de quem revisa. O Claude não junta PR");
  }
  if (["push_files", "create_or_update_file", "delete_file"].includes(action)) {
    if (protectedBranch) return deny("dev e prod só recebem mudança por PR. Grave na sua branch de trabalho");
    return ask("Isto grava direto no GitHub, sem passar pelo git local. Confirme a branch e o conteúdo");
  }
  if (["create_pull_request", "update_pull_request", "update_pull_request_branch"].includes(action)) {
    return ask("PR só se abre ou se muda com o ok explícito da pessoa");
  }
  if (["update_ref", "delete_branch", "create_ref"].includes(action) && protectedBranch) {
    return deny("dev e prod não se mexem por fora do PR");
  }
  return null;
}

// Recebe o que o Claude Code manda antes de cada ferramenta (nome e entrada) e
// devolve { decision, reason } ou null. Exportada para os testes chamarem
// direto, sem precisar rodar o script.
export function decide(input, env = process.env) {
  const tool = input?.tool_name;
  const ti = input?.tool_input || {};
  const cwd = input?.cwd || process.cwd();
  const ctx = { cwd, projectDir: env.CLAUDE_PROJECT_DIR || cwd, env };

  if (tool === "Bash") return checkBash(String(ti.command || ""), ctx);

  if (tool === "Read" || tool === "NotebookRead") {
    return isSecretEnvFile(ti.file_path) ? deny("Arquivo .env tem segredos de verdade. Use o .env.example") : null;
  }
  if (tool === "Grep" || tool === "Glob") {
    const target = [ti.path, ti.glob, ti.pattern && tool === "Glob" ? ti.pattern : ""].filter(Boolean);
    return target.some((t) => isSecretEnvFile(t) || /(^|\/)\.env(\.\*|\*)/.test(t))
      ? deny("Arquivo .env tem segredos de verdade. Use o .env.example")
      : null;
  }
  if (tool === "Edit" || tool === "Write" || tool === "MultiEdit") return checkFileWrite(ti.file_path, ctx);
  if (tool === "NotebookEdit") return checkFileWrite(ti.notebook_path, ctx);
  if (typeof tool === "string" && tool.startsWith("mcp__")) return checkGithubTool(tool, ti);
  return null;
}

// Lê a entrada do Claude Code, decide e escreve a resposta no formato de hook.
// Entrada ilegível não decide nada, para um erro aqui não travar a sessão.
function main() {
  let raw = "";
  try {
    raw = readFileSync(0, "utf8");
  } catch {
    return;
  }
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return;
  }
  const result = decide(input);
  if (!result) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: result.decision,
        permissionDecisionReason: result.reason,
      },
    }),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
