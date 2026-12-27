import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAuthStore } from "@/stores";

import { cashRegisterGuide } from "./guide";
import CashRegisterPage from "./page";

/**
 * Liga o texto da Ajuda à tela de verdade: se alguém tirar ou renomear um item
 * da page.tsx, o teste avisa que a explicação ficou solta.
 */

// Referências estáveis (mock com identidade nova a cada render causa laço).
const h = vi.hoisted(() => {
  const mutation = () => ({ mutateAsync: vi.fn(), isPending: false });
  return {
    auth: { user: { role: "owner" } },
    register: { data: null as unknown, isLoading: false, refetch: vi.fn() },
    summary: {
      data: null as unknown,
      isLoading: false,
      error: null as Error | null,
      refetch: vi.fn(),
    },
    movements: {
      data: { items: [], meta: { total: 0, page: 1, totalPages: 1 } },
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    },
    mutation: mutation(),
  };
});

vi.mock("@/hooks/use-cash-register", () => ({
  useCashRegister: () => h.register,
  useOpenCashRegister: () => h.mutation,
  useCloseCashRegister: () => h.mutation,
}));
vi.mock("@/hooks/use-cash-movement", () => ({
  useCashMovementSummary: () => h.summary,
  useCashMovements: () => h.movements,
  useCashWithdrawal: () => h.mutation,
  useCashDeposit: () => h.mutation,
  useCashSale: () => h.mutation,
  useCashRefund: () => h.mutation,
}));
vi.mock("@/contexts/auth-provider", () => ({ useAuth: () => h.auth }));
vi.mock("@/components/sidebar-menu-management", () => ({ default: () => null }));
vi.mock("@/components/notifications/notification-bell", () => ({
  NotificationBell: () => null,
}));
vi.mock("@/components/store-setup-notice", () => ({
  StoreSetupNotice: () => null,
}));

const OPEN_REGISTER = {
  id: "cx1",
  openingBalance: 100,
  openedAt: "2026-10-20T13:54:00.000Z",
  operatorId: "u1",
};
const SUMMARY = {
  totalSales: 50,
  totalDeposits: 20,
  totalWithdrawals: 10,
  totalRefunds: 0,
  totalCash: 60,
  totalPix: 0,
  totalCredit: 0,
  totalDebit: 0,
};

const CLOSED_TITLES = ["Caixa fechado", "Fundo de troco", "Abrir caixa"];
const OPEN_TITLES = [
  "Caixa aberto",
  "Fundo de troco",
  "Venda",
  "Suprimento",
  "Sangria",
  "Reembolso",
  "Entradas e Saídas",
  "Valor líquido",
  "Esperado na gaveta",
  "Fechar caixa",
  "Extrato de movimentos",
];

const targetsOnPage = () =>
  new Set(
    Array.from(document.querySelectorAll<HTMLElement>("[data-guide]")).map(
      (element) => element.dataset.guide,
    ),
  );

/** Abre a Ajuda pelo botão do header e devolve os nomes da lista. */
async function openGuideList() {
  fireEvent.click(
    screen.getByRole("button", { name: "Ajuda sobre esta página" }),
  );
  const dialog = await screen.findByRole("dialog", {
    name: "Oi, eu sou o Bili!",
  });
  fireEvent.click(within(dialog).getByRole("button", { name: "Ver lista" }));
  return within(screen.getByRole("dialog"))
    .getAllByRole("listitem")
    .map((item) => item.textContent);
}

const initialAuth = useAuthStore.getState();

beforeEach(() => {
  h.register.data = null;
  h.summary.data = null;
  h.summary.isLoading = false;
  h.summary.error = null;
  vi.stubGlobal("scrollTo", vi.fn());
  // O jsdom não calcula layout: sem isto, todo item pareceria escondido.
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([
    {},
  ] as unknown as DOMRectList);
});

afterEach(() => {
  useAuthStore.setState(initialAuth, true);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda do Controle de Caixa", () => {
  it("todo item marcado na tela tem explicação, e o contrário também", () => {
    const { unmount } = render(<CashRegisterPage />);
    const closed = targetsOnPage();
    unmount();
    h.register.data = OPEN_REGISTER;
    h.summary.data = SUMMARY;
    render(<CashRegisterPage />);
    const onPage = new Set([...closed, ...targetsOnPage()]);

    expect([...onPage].sort()).toEqual(
      [...new Set(cashRegisterGuide.items.map((item) => item.target))].sort(),
    );
  });

  it("com o caixa fechado, explica só a abertura", async () => {
    render(<CashRegisterPage />);
    expect(await openGuideList()).toEqual(CLOSED_TITLES);
  });

  it("com o caixa aberto, explica o turno inteiro", async () => {
    h.register.data = OPEN_REGISTER;
    h.summary.data = SUMMARY;
    render(<CashRegisterPage />);
    expect(await openGuideList()).toEqual(OPEN_TITLES);
  });

  it("caixa de outro operador: abre mesmo sem os totais e diz o motivo", async () => {
    useAuthStore.setState({
      user: { id: "u2", name: "Outra pessoa", role: "manager" } as never,
    });
    h.register.data = OPEN_REGISTER;
    h.summary.error = new Error("403");
    render(<CashRegisterPage />);
    expect(await openGuideList()).toEqual(OPEN_TITLES);

    fireEvent.click(screen.getByRole("button", { name: "Caixa aberto" }));
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "Só quem abriu vê os totais",
    );
  });

  it("enquanto os totais carregam, pula o que ainda não apareceu", async () => {
    h.register.data = OPEN_REGISTER;
    h.summary.isLoading = true;
    render(<CashRegisterPage />);
    expect(await openGuideList()).toEqual(
      OPEN_TITLES.filter((title) => title !== "Entradas e Saídas"),
    );
  });

  it("Entrada e Saída estão marcadas na barra do celular e no topo do computador", () => {
    h.register.data = OPEN_REGISTER;
    h.summary.data = SUMMARY;
    render(<CashRegisterPage />);
    for (const name of ["entrada", "saida"]) {
      const buttons = document.querySelectorAll(`[data-guide="${name}"]`);
      expect(buttons).toHaveLength(2);
      const parents = Array.from(buttons).map((b) => b.parentElement!.className);
      expect(parents.filter((c) => c.includes("md:hidden"))).toHaveLength(1);
      expect(parents.filter((c) => c.includes("md:flex"))).toHaveLength(1);
    }
  });

  it("os textos seguem as regras: curtos, sem nome de gente e sem promessa", () => {
    for (const { title, what, why = "", warning = "" } of cashRegisterGuide.items) {
      const text = `${what} ${why} ${warning}`;
      expect(text.length, title).toBeLessThanOrEqual(230);
      expect(text, title).not.toMatch(/grátis|cupom|desconto|em breve/i);
    }
  });
});
