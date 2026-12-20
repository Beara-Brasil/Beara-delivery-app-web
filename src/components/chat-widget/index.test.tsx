import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ChatWidget } from "./index";

const mocks = vi.hoisted(() => ({
  auth: {
    isAuthenticated: true,
    user: { id: "customer-1", name: "Cliente", role: "client" } as { id: string; name: string; role: string },
  },
  useChat: vi.fn(),
  pathname: "/",
  sendMessage: vi.fn(),
  startNewConversation: vi.fn(),
}));

vi.mock("@/contexts/auth-provider", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/hooks/use-chat", () => ({ useChat: mocks.useChat }));
vi.mock("next/navigation", () => ({ usePathname: () => mocks.pathname }));

const state = (over = {}) => ({
  conversation: { id: "conv-1", status: "open", assignedTo: { id: "s1", name: "Ana", photoUrl: null } },
  messages: [
    { id: "m1", conversationId: "conv-1", authorId: "s1", body: "Como podemos ajudar?", created_at: "2026-01-01T12:00:00.000Z", read_at: null },
  ],
  isLoading: false,
  isConnected: true,
  error: null,
  isClosed: false,
  sendMessage: mocks.sendMessage,
  startNewConversation: mocks.startNewConversation,
  ...over,
});

const openPanel = () =>
  fireEvent.click(screen.getByRole("button", { name: "Abrir conversa com o suporte" }));

beforeEach(() => {
  mocks.pathname = "/";
  mocks.auth.isAuthenticated = true;
  mocks.auth.user = { id: "customer-1", name: "Cliente", role: "client" };
  mocks.sendMessage.mockReset().mockResolvedValue(undefined);
  mocks.startNewConversation.mockReset();
  mocks.useChat.mockReturnValue(state());
});

describe("ChatWidget", () => {
  it("não aparece na página dos pedidos salvos (servidor fora do ar)", () => {
    mocks.pathname = "/saved-orders";
    render(<ChatWidget />);
    expect(screen.queryByRole("button", { name: "Abrir conversa com o suporte" })).not.toBeInTheDocument();
  });

  it("não aparece para quem não está autenticado", () => {
    mocks.auth.isAuthenticated = false;
    render(<ChatWidget />);
    expect(screen.queryByRole("button", { name: "Abrir conversa com o suporte" })).not.toBeInTheDocument();
  });

  it("não aparece para o atendente, que usa a tela de atendimento", () => {
    mocks.auth.user = { id: "s1", name: "Ana", role: "support" };
    render(<ChatWidget />);
    expect(screen.queryByRole("button", { name: "Abrir conversa com o suporte" })).not.toBeInTheDocument();
    expect(mocks.useChat).toHaveBeenLastCalledWith(false);
  });

  it("só liga o chat quando o painel abre", () => {
    render(<ChatWidget />);
    expect(mocks.useChat).toHaveBeenLastCalledWith(false);
    openPanel();
    expect(mocks.useChat).toHaveBeenLastCalledWith(true);
  });

  it("mostra a conversa, o atendente e envia mensagem", async () => {
    render(<ChatWidget />);
    openPanel();

    expect(screen.getByText("Como podemos ajudar?")).toBeInTheDocument();
    expect(screen.getByText("Atendimento: Ana")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: "Mensagem para o suporte" }), {
      target: { value: "Preciso de ajuda" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar mensagem" }));
    await waitFor(() => expect(mocks.sendMessage).toHaveBeenCalledWith("Preciso de ajuda"));
  });

  it("Enter envia a mensagem e Shift+Enter não", async () => {
    render(<ChatWidget />);
    openPanel();
    const box = screen.getByRole("textbox", { name: "Mensagem para o suporte" });
    fireEvent.change(box, { target: { value: "Oi" } });
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    expect(mocks.sendMessage).not.toHaveBeenCalled();
    fireEvent.keyDown(box, { key: "Enter" });
    await waitFor(() => expect(mocks.sendMessage).toHaveBeenCalledWith("Oi"));
  });

  it("conversa encerrada bloqueia o envio e oferece uma nova", () => {
    mocks.useChat.mockReturnValue(state({ isClosed: true }));
    render(<ChatWidget />);
    openPanel();

    expect(screen.getByText("Conversa encerrada.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Mensagem para o suporte" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Iniciar nova conversa" }));
    expect(mocks.startNewConversation).toHaveBeenCalled();
  });

  it("mostra o erro do chat", () => {
    mocks.useChat.mockReturnValue(state({ error: "Não foi possível conectar ao suporte.", isConnected: false }));
    render(<ChatWidget />);
    openPanel();
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível conectar ao suporte.");
  });
});
