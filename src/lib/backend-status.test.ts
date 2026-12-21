import { afterEach, describe, expect, it, vi } from "vitest";

import {
  isBackendDown,
  reportBackendResponse,
  resetBackendStatusForTests,
  subscribeBackendStatus,
} from "./backend-status";

afterEach(() => {
  resetBackendStatusForTests();
});

describe("backend-status", () => {
  it.each([502, 503, 504])("%i do proxy marca o back como fora do ar", (status) => {
    reportBackendResponse(status);
    expect(isBackendDown()).toBe(true);
  });

  it.each([200, 400, 401, 404, 500])("%i não marca", (status) => {
    reportBackendResponse(status);
    expect(isBackendDown()).toBe(false);
  });

  it("a primeira resposta normal depois da queda desmarca", () => {
    reportBackendResponse(502);
    reportBackendResponse(200);
    expect(isBackendDown()).toBe(false);
  });

  it("avisa quem escuta só quando o estado muda", () => {
    const listener = vi.fn();
    subscribeBackendStatus(listener);

    reportBackendResponse(502);
    reportBackendResponse(504);
    reportBackendResponse(200);

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
