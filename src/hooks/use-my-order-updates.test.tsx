import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

type Handler = (...args: unknown[]) => void;

const socket = vi.hoisted(() => {
  const handlers = new Map<string, Handler>();
  return {
    handlers,
    on: vi.fn((event: string, handler: Handler) => {
      handlers.set(event, handler);
    }),
    emit: vi.fn(),
    disconnect: vi.fn(),
  };
});
const io = vi.hoisted(() => vi.fn(() => socket));

vi.mock("socket.io-client", () => ({ io }));

async function loadHook() {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test/");
  return (await import("./use-my-order-updates")).useMyOrderUpdates;
}

function fire(event: string, ...args: unknown[]) {
  act(() => {
    socket.handlers.get(event)?.(...args);
  });
}

beforeEach(() => {
  socket.handlers.clear();
  socket.on.mockClear();
  socket.emit.mockReset();
  socket.disconnect.mockClear();
  io.mockClear();
});

describe("useMyOrderUpdates", () => {
  it("entra na sala do cliente e fica ao vivo quando o back confirma", async () => {
    const useMyOrderUpdates = await loadHook();
    socket.emit.mockImplementation((_event: string, _body: unknown, ack: (r: unknown) => void) =>
      ack({ ok: true }),
    );
    const { result } = renderHook(() => useMyOrderUpdates(vi.fn()));

    expect(io).toHaveBeenCalledWith("https://api.test/orders", expect.any(Object));
    expect(result.current.isLive).toBe(false);

    fire("connect");

    expect(socket.emit).toHaveBeenCalledWith("joinMyOrders", undefined, expect.any(Function));
    expect(result.current.isLive).toBe(true);
  });

  it("back sem o evento não confirma: continua sem ao vivo", async () => {
    const useMyOrderUpdates = await loadHook();
    const { result } = renderHook(() => useMyOrderUpdates(vi.fn()));

    fire("connect");

    expect(result.current.isLive).toBe(false);
  });

  it("repassa a mudança de status e ressincroniza ao reconectar", async () => {
    const useMyOrderUpdates = await loadHook();
    const onUpdate = vi.fn();
    renderHook(() => useMyOrderUpdates(onUpdate));

    fire("connect");
    expect(onUpdate).not.toHaveBeenCalled();

    const event = { id: "o1", status: "IN_PRODUCTION", statusChangedAt: null };
    fire("myOrderStatusUpdated", event);
    expect(onUpdate).toHaveBeenCalledWith(event);

    fire("disconnect");
    fire("connect");
    expect(onUpdate).toHaveBeenLastCalledWith(null);
  });

  it("desligado não abre conexão, e desmontar fecha", async () => {
    const useMyOrderUpdates = await loadHook();
    renderHook(() => useMyOrderUpdates(vi.fn(), false));
    expect(io).not.toHaveBeenCalled();

    const { unmount } = renderHook(() => useMyOrderUpdates(vi.fn()));
    unmount();
    expect(socket.disconnect).toHaveBeenCalled();
  });
});
