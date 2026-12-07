import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SupportDesk } from "./index";

const mocks = vi.hoisted(() => ({
  desk: {} as Record<string, unknown>,
  user: { id: "s1", name: "Ana", role: "support" },
}));

vi.mock("@/contexts/auth-provider", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@/hooks/use-support-desk", () => ({ useSupportDesk: () => mocks.desk }));

const conv = (over = {}) => ({
  id: "a",
  requesterId: "c1",
  companyId: null,
  orderId: "o1",
  assignedToId: null,
  status: "open",
  lastMessageAt: "2026-01-01T12:00:00.000Z",
  created_at: "2026-01-01T12:00:00.000Z",
  closed_at: null,
  requester: { id: "c1", name: "Maria Cliente", photoUrl: null },
  company: null,
  order: { id: "o1", orderNumber: 6 },
  messages: [{ id: "m1", conversationId: "a", authorId: "c1", body: "Meu pedido atrasou", created_at: "2026-01-01T12:00:00.000Z", read_at: null }],
  ...over,
});

function setDesk(over: Record<string, unknown> = {}) {
  const queue = (over.queue as unknown[]) ?? [conv()];
  mocks.desk = {
    status: "open",
    changeStatus: vi.fn(),
    queue,
    selected: null,
    selectedId: null,
    select: vi.fn(),
    messages: [],
    isConnected: true,
    isLoadingQueue: false,
    error: null,
    sendMessage: vi.fn().mockResolvedValue(undefined),
    assign: vi.fn(),
    close: vi.fn(),
    ...over,
  };
}

beforeEach(() => setDesk());

describe("SupportDesk", () => {
  it("lista a fila com solicitante, pedido, última mensagem e dono", () => {
    render(<SupportDesk />);
    expect(screen.getByText("Maria Cliente")).toBeInTheDocument();
    expect(screen.getByText("Cliente · pedido nº 6")).toBeInTheDocument();
    expect(screen.getByText("Meu pedido atrasou")).toBeInTheDocument();
    expect(screen.getByText("Sem atendente")).toBeInTheDocument();
    expect(screen.getByText("Escolha uma conversa na fila.")).toBeInTheDocument();
  });

  it("clicar na fila seleciona a conversa e as abas trocam o status", () => {
    render(<SupportDesk />);
    fireEvent.click(screen.getByText("Maria Cliente"));
    expect(mocks.desk.select).toHaveBeenCalledWith("a");
    fireEvent.click(screen.getByRole("tab", { name: "Encerradas" }));
    expect(mocks.desk.changeStatus).toHaveBeenCalledWith("closed");
  });

  it("Enter envia a resposta e Shift+Enter não", async () => {
    setDesk({ selected: conv(), selectedId: "a" });
    render(<SupportDesk />);
    const box = screen.getByRole("textbox", { name: "Resposta ao solicitante" });
    fireEvent.change(box, { target: { value: "Já vejo" } });
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    expect(mocks.desk.sendMessage).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: "Enter" });
    await waitFor(() => expect(mocks.desk.sendMessage).toHaveBeenCalledWith("Já vejo"));
  });

  it("conversa sem dono: pode assumir, encerrar e responder", async () => {
    setDesk({ selected: conv(), selectedId: "a" });
    render(<SupportDesk />);

    fireEvent.click(screen.getByRole("button", { name: "Assumir" }));
    expect(mocks.desk.assign).toHaveBeenCalledWith("a");

    fireEvent.change(screen.getByRole("textbox", { name: "Resposta ao solicitante" }), {
      target: { value: "Vou verificar" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar resposta" }));
    await waitFor(() => expect(mocks.desk.sendMessage).toHaveBeenCalledWith("Vou verificar"));

    fireEvent.click(screen.getByRole("button", { name: "Encerrar" }));
    expect(mocks.desk.close).toHaveBeenCalledWith("a");
  });

  it("conversa de outro atendente: só leitura", () => {
    setDesk({
      selected: conv({ assignedToId: "s2", assignedTo: { id: "s2", name: "Beto", photoUrl: null } }),
      selectedId: "a",
    });
    render(<SupportDesk />);
    expect(screen.getAllByText(/Com Beto/).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Assumir" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Encerrar" })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Resposta ao solicitante" })).toBeDisabled();
  });

  it("conversa encerrada: sem ações e sem resposta", () => {
    setDesk({ selected: conv({ status: "closed", assignedToId: "s1" }), selectedId: "a" });
    render(<SupportDesk />);
    expect(screen.queryByRole("button", { name: "Encerrar" })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Resposta ao solicitante" })).toBeDisabled();
  });

  it("mostra o erro do atendimento", () => {
    setDesk({ error: "Não foi possível carregar a fila." });
    render(<SupportDesk />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar a fila.");
  });
});
