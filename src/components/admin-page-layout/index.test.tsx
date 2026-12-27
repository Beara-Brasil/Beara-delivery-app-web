import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { RotateCcw, Settings } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PageGuide } from "@/components/bili-guide/types";
import { AdminPageLayout } from "./index";

// Referência estável: o mesmo objeto a cada render.
const auth = vi.hoisted(() => ({ user: { role: "owner" } }));

vi.mock("@/contexts/auth-provider", () => ({
  useAuth: () => auth,
}));

// Sidebar e sino têm testes próprios; aqui só interessa o header.
vi.mock("@/components/sidebar-menu-management", () => ({
  default: () => null,
}));
vi.mock("@/components/notifications/notification-bell", () => ({
  NotificationBell: () => <button type="button">Notificações</button>,
}));
// O aviso de cadastro incompleto também tem teste próprio.
vi.mock("@/components/store-setup-notice", () => ({
  StoreSetupNotice: () => <div data-testid="aviso-cadastro" />,
}));

describe("AdminPageLayout - header", () => {
  it("mostra o aviso de cadastro incompleto acima do header", () => {
    render(
      <AdminPageLayout title="Configurações" icon={Settings}>
        conteúdo
      </AdminPageLayout>,
    );

    const aviso = screen.getByTestId("aviso-cadastro");
    const header = screen.getByRole("banner");
    expect(
      aviso.compareDocumentPosition(header) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('mostra o título e o papel "Dono" no header', () => {
    render(
      <AdminPageLayout title="Configurações" icon={Settings}>
        conteúdo
      </AdminPageLayout>,
    );

    const header = screen.getByRole("banner");
    expect(
      within(header).getByRole("heading", { level: 1, name: "Configurações" }),
    ).toBeInTheDocument();
    expect(within(header).getByText("Dono")).toBeInTheDocument();
  });

  it("mantém o botão da tela junto do papel e do sino", () => {
    render(
      <AdminPageLayout
        title="Controle de Caixa"
        icon={Settings}
        action={{ label: "Atualizar", onClick: vi.fn() }}
      >
        conteúdo
      </AdminPageLayout>,
    );

    const header = screen.getByRole("banner");
    expect(within(header).getByRole("button", { name: "Atualizar" })).toBeInTheDocument();
    expect(within(header).getByText("Dono")).toBeInTheDocument();
    expect(within(header).getByRole("button", { name: "Notificações" })).toBeInTheDocument();
  });
});

describe("AdminPageLayout - header padronizado (LDMF-392)", () => {
  it("mostra o subtítulo no header quando a tela passa", () => {
    render(
      <AdminPageLayout
        title="Controle de Caixa"
        icon={Settings}
        subtitle="Abertura, fechamento e movimentos financeiros"
      >
        conteúdo
      </AdminPageLayout>,
    );

    const header = screen.getByRole("banner");
    expect(
      within(header).getByText("Abertura, fechamento e movimentos financeiros"),
    ).toBeInTheDocument();
  });

  it("o botão único usa o rótulo e a ação da tela", () => {
    const onClick = vi.fn();
    render(
      <AdminPageLayout
        title="Configurações"
        icon={Settings}
        action={{ label: "Restaurar padrão", icon: RotateCcw, onClick }}
      >
        conteúdo
      </AdminPageLayout>,
    );

    const header = screen.getByRole("banner");
    // O rótulo fica no aria-label: no mobile o botão mostra só o ícone.
    fireEvent.click(within(header).getByRole("button", { name: "Restaurar padrão" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("em andamento, troca o rótulo e trava o botão", () => {
    render(
      <AdminPageLayout
        title="Dashboard"
        icon={Settings}
        action={{
          label: "Atualizar",
          busyLabel: "Atualizando...",
          busy: true,
          onClick: vi.fn(),
        }}
      >
        conteúdo
      </AdminPageLayout>,
    );

    expect(screen.getByRole("button", { name: "Atualizando..." })).toBeDisabled();
  });

  it("sem ação, o header não mostra botão da tela", () => {
    render(
      <AdminPageLayout title="Cozinha" icon={Settings}>
        conteúdo
      </AdminPageLayout>,
    );

    expect(screen.queryByRole("button", { name: "Atualizar" })).not.toBeInTheDocument();
  });

  it("o botão de Ajuda abre o modal da página", () => {
    render(
      <AdminPageLayout title="Controle de Caixa" icon={Settings}>
        conteúdo
      </AdminPageLayout>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ajuda sobre esta página" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Ajuda: Controle de Caixa")).toBeInTheDocument();
    expect(
      within(dialog).getByText("O guia desta página ainda está sendo preparado."),
    ).toBeInTheDocument();
  });

  it("o modal de Ajuda mostra o conteúdo que a tela passa", () => {
    render(
      <AdminPageLayout
        title="Controle de Caixa"
        icon={Settings}
        help={<p>Sangria é a retirada de dinheiro da gaveta.</p>}
      >
        conteúdo
      </AdminPageLayout>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ajuda sobre esta página" }));
    expect(
      within(screen.getByRole("dialog")).getByText(
        "Sangria é a retirada de dinheiro da gaveta.",
      ),
    ).toBeInTheDocument();
  });

  it("com fillViewport, o main ocupa o que sobra abaixo do header", () => {
    render(
      <AdminPageLayout title="Cozinha" icon={Settings} fillViewport>
        conteúdo
      </AdminPageLayout>,
    );

    // A Cozinha descontava 52px fixos e o header real tem 61/65px: a página
    // rolava. Agora o main é flex e encolhe (min-h-0) no espaço que sobra.
    const main = screen.getByRole("main");
    expect(main).toHaveClass("flex", "min-h-0", "flex-col");
    expect(main.parentElement).toHaveClass("h-dvh", "overflow-hidden");
  });

  it("o botão de som mostra o estado e alterna", () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <AdminPageLayout
        title="Cozinha"
        icon={Settings}
        sound={{ enabled: true, onToggle }}
      >
        conteúdo
      </AdminPageLayout>,
    );

    const ligado = screen.getByRole("button", { name: "Som ligado" });
    expect(ligado).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(ligado);
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender(
      <AdminPageLayout
        title="Cozinha"
        icon={Settings}
        sound={{ enabled: false, onToggle }}
      >
        conteúdo
      </AdminPageLayout>,
    );
    expect(screen.getByRole("button", { name: "Som desligado" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("sem a prop sound, o header não mostra o botão de som", () => {
    render(
      <AdminPageLayout title="Caixa" icon={Settings}>
        conteúdo
      </AdminPageLayout>,
    );

    expect(screen.queryByRole("button", { name: /^Som / })).not.toBeInTheDocument();
  });
});

describe("AdminPageLayout - Ajuda com o Bili", () => {
  const GUIDE: PageGuide = {
    intro: { title: "Oi, eu sou o Bili!", what: "Esta é a tela de teste." },
    items: [],
  };
  const helpButton = () =>
    screen.getByRole("button", { name: "Ajuda sobre esta página" });
  const renderPage = (guide: () => Promise<PageGuide>, extra?: string) =>
    render(
      <AdminPageLayout title="Controle de Caixa" icon={Settings} guide={guide}>
        conteúdo
        {extra && <div role="dialog">{extra}</div>}
      </AdminPageLayout>,
    );

  beforeEach(() => vi.stubGlobal("scrollTo", vi.fn()));
  afterEach(() => vi.unstubAllGlobals());

  it("só baixa o guia no toque e abre o Bili no lugar do modal", async () => {
    const load = vi.fn(async () => GUIDE);
    renderPage(load);
    expect(load).not.toHaveBeenCalled();

    fireEvent.click(helpButton());
    expect(
      await screen.findByRole("dialog", { name: "Oi, eu sou o Bili!" }),
    ).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Ajuda: Controle de Caixa")).not.toBeInTheDocument();
  });

  it("toque repetido enquanto baixa não pede de novo", async () => {
    let finish: (guide: PageGuide) => void = () => {};
    const load = vi.fn(
      () => new Promise<PageGuide>((resolve) => (finish = resolve)),
    );
    renderPage(load);
    fireEvent.click(helpButton());
    expect(helpButton()).toHaveAttribute("aria-busy", "true");
    fireEvent.click(helpButton());
    expect(load).toHaveBeenCalledTimes(1);

    await act(async () => finish(GUIDE));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("sem internet, o modal explica e o próximo toque tenta de novo", async () => {
    const load = vi
      .fn<() => Promise<PageGuide>>()
      .mockRejectedValueOnce(new Error("sem rede"))
      .mockResolvedValue(GUIDE);
    renderPage(load);
    fireEvent.click(helpButton());
    expect(
      await screen.findByText(/Não foi possível abrir a ajuda/),
    ).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    fireEvent.click(helpButton());
    expect(
      await screen.findByRole("dialog", { name: "Oi, eu sou o Bili!" }),
    ).toBeInTheDocument();
  });

  it("não abre por cima de uma janela aberta enquanto baixava", async () => {
    renderPage(async () => GUIDE, "Nova entrada");
    fireEvent.click(helpButton());
    await vi.waitFor(() =>
      expect(helpButton()).not.toHaveAttribute("aria-busy"),
    );
    expect(screen.queryByText("Oi, eu sou o Bili!")).not.toBeInTheDocument();
  });
});
