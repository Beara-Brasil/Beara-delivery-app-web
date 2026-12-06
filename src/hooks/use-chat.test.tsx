import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (...args: unknown[]) => void;
type AckCallback = (timeout: Error | null, ack?: unknown) => void;

const mocks = vi.hoisted(() => {
  const handlers = new Map<string, Handler>();
  const acks = new Map<string, unknown>();
  const socket = {
    handlers,
    acks,
    connected: true,
    on: vi.fn(),
    emit: vi.fn(),
    timeout: vi.fn(),
    disconnect: vi.fn(),
  };
  socket.on.mockImplementation((event: string, handler: Handler) => {
    handlers.set(event, handler);
    return socket;
  });
  socket.timeout.mockReturnValue(socket);
  socket.emit.mockImplementation((event: string, _body: unknown, ack?: AckCallback) => {
    if (ack) ack(null, acks.get(event) ?? { ok: true, data: {} });
    return socket;
  });
  return {
    socket,
    io: vi.fn(() => socket),
    openConversation: vi.fn(),
    getMessages: vi.fn(),
  };
});

vi.mock("socket.io-client", () => ({ io: mocks.io }));
vi.mock("@/lib/socket-auth", () => ({ socketAuthProvider: "auth-provider" }));
vi.mock("@/services/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/api")>();
  return {
    ...actual,
    apiService: {
      support: {
        openConversation: mocks.openConversation,
        getMessages: mocks.getMessages,
      },
    },
  };
});

const conversation = {
  id: "conv-1",
  requesterId: "customer-1",
  companyId: null,
  orderId: null,
  assignedToId: null,
  status: "open",
  lastMessageAt: "2026-01-01T12:00:00.000Z",
  created_at: "2026-01-01T12:00:00.000Z",
  closed_at: null,
};
const message = (id: string, at: string, authorId = "support-1") => ({
  id,
  conversationId: "conv-1",
  authorId,
  body: `mensagem ${id}`,
  created_at: at,
  read_at: null,
});

async function loadHook() {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test/");
  return (await import("./use-chat")).useChat;
}

async function flush() {
  await act(async () => {
    for (let index = 0; index < 12; index += 1) await Promise.resolve();
  });
}

const emitted = (event: string) =>
  mocks.socket.emit.mock.calls.filter(([name]) => name === event);

beforeEach(() => {
  mocks.socket.handlers.clear();
  mocks.socket.acks.clear();
  mocks.socket.on.mockClear();
  mocks.socket.emit.mockClear();
  mocks.socket.disconnect.mockClear();
  mocks.io.mockClear();
  mocks.openConversation.mockReset().mockResolvedValue({ success: true, data: conversation });
  // A API devolve mais recentes primeiro; o hook mostra em ordem de envio.
  mocks.getMessages.mockReset().mockResolvedValue({
    success: true,
    data: {
      data: [message("m2", "2026-01-01T12:05:00.000Z"), message("m1", "2026-01-01T12:00:00.000Z", "customer-1")],
      meta: { page: 1, limit: 50, total: 2, totalPages: 1 },
    },
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("useChat (suporte pelo backend)", () => {
  it("abre a conversa, carrega o histórico em ordem e conecta no /support do back", async () => {
    const useChat = await loadHook();
    const { result } = renderHook(() => useChat(true));
    await flush();

    expect(mocks.openConversation).toHaveBeenCalledOnce();
    expect(mocks.getMessages).toHaveBeenCalledWith("conv-1", { page: 1, limit: 50 }, expect.any(AbortSignal));
    expect(result.current.messages.map((item) => item.id)).toEqual(["m1", "m2"]);
    expect(mocks.io).toHaveBeenCalledWith("https://api.example.test/support", { auth: "auth-provider" });
  });

  it("entra na sala da conversa ao conectar e marca como lida", async () => {
    const useChat = await loadHook();
    const { result } = renderHook(() => useChat(true));
    await flush();

    act(() => mocks.socket.handlers.get("connect")?.());
    expect(emitted("conversation:join")[0][1]).toEqual({ conversationId: "conv-1" });
    expect(emitted("message:read")[0][1]).toEqual({ conversationId: "conv-1" });
    expect(result.current.isConnected).toBe(true);
  });

  it("mostra o erro do back quando não consegue entrar na sala", async () => {
    mocks.socket.acks.set("conversation:join", { ok: false, error: { status: 404, message: "Conversa não encontrada." } });
    const useChat = await loadHook();
    const { result } = renderHook(() => useChat(true));
    await flush();

    act(() => mocks.socket.handlers.get("connect")?.());
    expect(result.current.isConnected).toBe(false);
    expect(result.current.error).toBe("Conversa não encontrada.");
  });

  it("recebe mensagem nova da conversa e ignora a de outra conversa", async () => {
    const useChat = await loadHook();
    const { result } = renderHook(() => useChat(true));
    await flush();

    act(() => {
      mocks.socket.handlers.get("message:new")?.(message("m3", "2026-01-01T12:10:00.000Z"));
      mocks.socket.handlers.get("message:new")?.({ ...message("x", "2026-01-01T12:11:00.000Z"), conversationId: "outra" });
    });
    expect(result.current.messages.map((item) => item.id)).toEqual(["m1", "m2", "m3"]);
  });

  it("envia pelo socket e mostra a mensagem confirmada no ack", async () => {
    const sent = message("m9", "2026-01-01T12:20:00.000Z", "customer-1");
    mocks.socket.acks.set("message:send", { ok: true, data: sent });
    const useChat = await loadHook();
    const { result } = renderHook(() => useChat(true));
    await flush();

    await act(async () => {
      await result.current.sendMessage("  oi  ");
    });
    expect(emitted("message:send")[0][1]).toEqual({ conversationId: "conv-1", body: "oi" });
    expect(result.current.messages.at(-1)?.id).toBe("m9");
  });

  it("repassa o motivo quando o back recusa a mensagem", async () => {
    mocks.socket.acks.set("message:send", { ok: false, error: { status: 429, message: "Muitas mensagens." } });
    const useChat = await loadHook();
    const { result } = renderHook(() => useChat(true));
    await flush();

    await act(async () => {
      await expect(result.current.sendMessage("oi")).rejects.toThrow("Muitas mensagens.");
    });
    expect(result.current.error).toBe("Muitas mensagens.");
  });

  it("marca a conversa como encerrada e abre uma nova quando pedido", async () => {
    const useChat = await loadHook();
    const { result } = renderHook(() => useChat(true));
    await flush();

    act(() =>
      mocks.socket.handlers.get("conversation:updated")?.({ conversationId: "conv-1", status: "closed", assignedToId: "s1" }),
    );
    expect(result.current.isClosed).toBe(true);
    expect(result.current.conversation?.assignedToId).toBe("s1");

    act(() => result.current.startNewConversation());
    await flush();
    expect(mocks.openConversation).toHaveBeenCalledTimes(2);
    expect(mocks.socket.disconnect).toHaveBeenCalled();
  });

  it("mostra o nome do atendente que assumiu", async () => {
    const useChat = await loadHook();
    const { result } = renderHook(() => useChat(true));
    await flush();

    act(() =>
      mocks.socket.handlers.get("conversation:updated")?.({
        conversationId: "conv-1",
        status: "open",
        assignedToId: "s1",
        assignedTo: { id: "s1", name: "Ana", photoUrl: null },
      }),
    );
    expect(result.current.conversation?.assignedTo?.name).toBe("Ana");
    expect(result.current.isClosed).toBe(false);
  });

  it("mostra erro quando não consegue abrir a conversa", async () => {
    mocks.openConversation.mockResolvedValue({ success: false, message: "Sem permissão." });
    const useChat = await loadHook();
    const { result } = renderHook(() => useChat(true));
    await flush();

    expect(result.current.error).toBe("Sem permissão.");
    expect(mocks.io).not.toHaveBeenCalled();
  });

  it("não faz nada desabilitado e desconecta ao desmontar", async () => {
    const useChat = await loadHook();
    const { rerender, unmount } = renderHook(({ on }) => useChat(on), { initialProps: { on: false } });
    await flush();
    expect(mocks.openConversation).not.toHaveBeenCalled();

    rerender({ on: true });
    await flush();
    unmount();
    expect(mocks.socket.disconnect).toHaveBeenCalled();
  });
});
