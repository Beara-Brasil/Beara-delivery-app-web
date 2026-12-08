import { afterEach, describe, expect, it, vi } from "vitest";

// Chave da área do entregador (LDMF-539): os testes de sempre rodam com ela
// ligada; os de "desligada" trocam o valor e voltam no afterEach.
const courier = vi.hoisted(() => ({ enabled: true }));
vi.mock("@/features/courier/config", () => ({
  get COURIER_ENABLED() {
    return courier.enabled;
  },
}));

afterEach(() => {
  courier.enabled = true;
});
import {
  getPrimaryWorkspaceLink,
  getWorkspaceLinks,
} from "./workspace-links";
import { hasRoutePermission } from "@/utils/permissions";

/**
 * O menu tinha um slot unico por role, o que serve para quem faz uma coisa
 * so. O primeiro cliente e uma pessoa so - dono, cozinheiro e entregador - e
 * enxergava apenas Gestao.
 */

const labels = (role?: string) =>
  getWorkspaceLinks(role).map((area) => area.label);

describe("getWorkspaceLinks", () => {
  it("admin enxerga so o painel da plataforma", () => {
    expect(labels("admin")).toEqual(["Admin"]);
  });

  it.each(["owner", "manager"])(
    "%s enxerga as areas do restaurante, sem Entregas",
    (role) => {
      // Entregas e so do entregador (LDMF-324).
      expect(labels(role)).toEqual(["Gestão", "Cozinha", "Financeiro"]);
    },
  );

  it("quem faz uma coisa so continua com a sua area", () => {
    expect(labels("cook")).toEqual(["Cozinha"]);
    expect(labels("delivery")).toEqual(["Entregas"]);
    expect(labels("financial")).toEqual(["Financeiro"]);
  });

  it("com a area do entregador desligada, o entregador fica sem Entregas", () => {
    courier.enabled = false;
    expect(labels("delivery")).toEqual([]);
    expect(getPrimaryWorkspaceLink("delivery")).toBeNull();
    expect(labels("cook")).toEqual(["Cozinha"]);
  });

  it("role sem area de trabalho nao mostra a secao", () => {
    expect(labels("client")).toEqual([]);
    expect(labels(undefined)).toEqual([]);
    expect(labels("role-que-nao-existe")).toEqual([]);
  });
});

describe("getPrimaryWorkspaceLink", () => {
  it("devolve a primeira area da role", () => {
    // A barra inferior do mobile tem tres colunas e nao comporta cinco
    // destinos - ela usa so esta. As demais ficam no menu do cabecalho.
    expect(getPrimaryWorkspaceLink("owner")?.label).toBe("Gestão");
    expect(getPrimaryWorkspaceLink("cook")?.label).toBe("Cozinha");
    expect(getPrimaryWorkspaceLink("delivery")?.label).toBe("Entregas");
    expect(getPrimaryWorkspaceLink("financial")?.label).toBe("Financeiro");
  });

  it("devolve null para quem nao tem area", () => {
    expect(getPrimaryWorkspaceLink("client")).toBeNull();
    expect(getPrimaryWorkspaceLink(undefined)).toBeNull();
  });
});

/**
 * O par que mais custa caro: item de menu apontando para rota que a role nao
 * alcanca leva direto pro "Acesso Negado". Foi o que motivou esta lista sair
 * de constantes de owner/admin (ver o comentario na BottomBar), e nada
 * impede que volte a divergir quando alguem mexer num dos dois lados.
 */
describe("menu e permissao nao divergem", () => {
  const ROLES = ["owner", "admin", "manager", "cook", "delivery", "financial"];

  it.each(ROLES)("toda area listada para %s e alcancavel", (role) => {
    for (const area of getWorkspaceLinks(role)) {
      expect(
        hasRoutePermission(area.href, role),
        `${role} nao alcanca ${area.href}`,
      ).toBe(true);
    }
  });
});

describe("atendente do suporte", () => {
  it("vê só o Atendimento, que a role alcança", () => {
    expect(labels("support")).toEqual(["Atendimento"]);
    expect(getPrimaryWorkspaceLink("support")?.href).toBe("/support");
    expect(hasRoutePermission("/support", "support")).toBe(true);
  });

  it("nenhuma outra role vê o Atendimento nem acessa /support", () => {
    for (const role of ["client", "owner", "admin", "manager", "financial", "cook", "delivery"]) {
      expect(labels(role)).not.toContain("Atendimento");
      expect(hasRoutePermission("/support", role)).toBe(false);
    }
  });
});
