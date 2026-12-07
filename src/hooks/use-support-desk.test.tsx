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
    getQueue: vi.fn(),
    getMessages: vi.fn(),
    assign: vi.fn(),
    close: vi.fn(),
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
        getQueue: mocks.getQueue,
        getMessages: mocks.getMessages,
        assign: mocks.assign,
        close: mocks.close,
      },
    },
  };
});

const conv = (id: string, over = {}) => ({
  id,
  requesterId: "c1",
  companyId: null,
  orderId: null,
  assignedToId: null,
  status: "open",
  lastMessageAt: "2026-01-01T12:00:00.000Z",
  created_at: "2026-01-01T12:00:00.000Z",
  closed_at: null,
  ...over,
});
const msg = (id: string, conversationId = "a") => ({
  id,
  conversationId,
  authorId: "c1",
  body: `msg ${id}`,
  created_at: "2026-01-01T12:00:00.000Z",
  read_at: null,
});
const page = <T,>(data: T[]) => ({ success: true, data: { data, meta: { page: 1, limit: 50, total: data.length, totalPages: 1 } } });

async function loadHook() {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.test");
  return (await import("./use-support-desk")).useSupportDesk;
}
async function flush() {
  await act(async () => {
    for (let index = 0; index < 12; index += 1) await Promise.resolve();
  });
}
const emitted = (event: string) => mocks.socket.emit.mock.calls.filter(([name]) => name === event);

beforeEach(() => {
  mocks.socket.handlers.clear();
  mocks.socket.acks.clear();
  mocks.socket.emit.mockClear();
  mocks.socket.disconnect.mockClear();
  mocks.io.mockClear();
  mocks.getQueue.mockReset().mockResolvedValue(page([conv("a"), conv("b", { assignedToId: "s2" })]));
  mocks.getMessages.mockReset().mockResolvedValue(page([msg("m1")]));
  mocks.assign.mockReset().mockResolvedValue({ success: true, data: conv("a", { assignedToId: "s1" }) });
  mocks.close.mockReset().mockResolvedValue({ success: true, data: conv("a", { status: "closed" }) });
});
afterEach(() => vi.unstubAllEnvs());

describe("useSupportDesk", () => {
  it("carrega a fila de abertas e conecta um socket em /support", async () => {
    const useSupportDesk = await loadHook();
    const { result } = renderHook(() => useSupportDesk());
    await flush();

    expect(mocks.io).toHaveBeenCalledWith("https://api.example.test/support", { auth: "auth-provider" });
    expect(mocks.getQueue).toHaveBeenCalledWith({ status: "open", page: 1, limit: 50 });
    expect(result.current.queue.map((item) => item.id)).toEqual(["a", "b"]);
  });

  it("selecionar carrega o histórico e entra na sala; trocar sai da anterior", async () => {
    const useSupportDesk = await loadHook();
    const { result } = renderHook(() => useSupportDesk());
    await flush();

    act(() => result.current.select("a"));
    await flush();
    expect(result.current.messages.map((item) => item.id)).toEqual(["m1"]);
    expect(emitted("conversation:join").at(-1)?.[1]).toEqual({ conversationId: "a" });

    act(() => result.current.select("b"));
    expect(emitted("conversation:leave").at(-1)?.[1]).toEqual({ conversationId: "a" });
    expect(emitted("conversation:join").at(-1)?.[1]).toEqual({ conversationId: "b" });
  });

  it("mensagem nova só entra na conversa aberta", async () => {
    const useSupportDesk = await loadHook();
    const { result } = renderHook(() => useSupportDesk());
    await flush();
    act(() => result.current.select("a"));
    await flush();

    act(() => {
      mocks.socket.handlers.get("message:new")?.(msg("m2", "a"));
      mocks.socket.handlers.get("message:new")?.(msg("x", "b"));
    });
    expect(result.current.messages.map((item) => item.id)).toEqual(["m1", "m2"]);
  });

  it("mensagem nova na conversa aberta também atualiza a prévia da fila", async () => {
    const useSupportDesk = await loadHook();
    const { result } = renderHook(() => useSupportDesk());
    await flush();
    act(() => result.current.select("a"));
    await flush();
    const before = mocks.getQueue.mock.calls.length;

    act(() => mocks.socket.handlers.get("message:new")?.(msg("m2", "a")));
    await flush();
    expect(mocks.getQueue.mock.calls.length).toBe(before + 1);
  });

  it("atividade e atualização de conversa recarregam a fila", async () => {
    const useSupportDesk = await loadHook();
    renderHook(() => useSupportDesk());
    await flush();
    const before = mocks.getQueue.mock.calls.length;

    act(() => mocks.socket.handlers.get("conversation:activity")?.({ conversationId: "a" }));
    act(() => mocks.socket.handlers.get("conversation:updated")?.({ conversationId: "a", status: "open", assignedToId: "s1" }));
    await flush();
    expect(mocks.getQueue.mock.calls.length).toBe(before + 2);
  });

  it("responde pelo socket na conversa selecionada", async () => {
    mocks.socket.acks.set("message:send", { ok: true, data: msg("r1", "a") });
    const useSupportDesk = await loadHook();
    const { result } = renderHook(() => useSupportDesk());
    await flush();
    act(() => result.current.select("a"));
    await flush();

    await act(async () => {
      await result.current.sendMessage(" Olá ");
    });
    expect(emitted("message:send").at(-1)?.[1]).toEqual({ conversationId: "a", body: "Olá" });
    expect(result.current.messages.map((item) => item.id)).toContain("r1");
  });

  it("assumir e encerrar pelo REST atualizam a fila; erro do back aparece", async () => {
    const useSupportDesk = await loadHook();
    const { result } = renderHook(() => useSupportDesk());
    await flush();

    await act(async () => {
      await result.current.assign("a");
    });
    expect(mocks.assign).toHaveBeenCalledWith("a");

    mocks.close.mockResolvedValue({ success: false, message: "Conversa de outro atendente." });
    await act(async () => {
      await result.current.close("b");
    });
    expect(result.current.error).toBe("Conversa de outro atendente.");
  });

  it("trocar para encerradas limpa a seleção e busca a outra fila", async () => {
    const useSupportDesk = await loadHook();
    const { result } = renderHook(() => useSupportDesk());
    await flush();
    act(() => result.current.select("a"));
    await flush();

    act(() => result.current.changeStatus("closed"));
    await flush();
    expect(result.current.selectedId).toBeNull();
    expect(mocks.getQueue).toHaveBeenLastCalledWith({ status: "closed", page: 1, limit: 50 });
  });
});
