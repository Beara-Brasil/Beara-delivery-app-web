import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { router } = vi.hoisted(() => ({ router: { push: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/contexts/auth-provider", () => ({
  useAuth: () => ({ user: null, isAuthenticated: false }),
}));

import { useUnauthorizedPage } from "./use-unauthorized-page";

describe("useUnauthorizedPage", () => {
  it("Fazer login abre o modal de login da home (openAuth=true)", () => {
    const { result } = renderHook(() => useUnauthorizedPage());

    act(() => result.current.handleLogin());

    // A home só abre o modal com ?openAuth=true; ?auth=required não abria nada.
    expect(router.push).toHaveBeenCalledWith("/?openAuth=true");
  });
});
