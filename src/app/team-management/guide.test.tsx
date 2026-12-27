import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  expectGuideRules,
  openGuideList,
  stubLayout,
  targetsOf,
  targetsOnPage,
} from "@/components/bili-guide/guide-test-utils";
import { useAuthStore } from "@/stores/auth-store";

import { teamGuide } from "./guide";
import TeamManagementPage from "./page";

const COOK = {
  id: "u-cook",
  name: "Pessoa da Cozinha",
  email: "cozinha@exemplo.com",
  role: "cook",
};

// Referência estável (mock com identidade nova a cada render causa laço).
const h = vi.hoisted(() => ({
  team: {
    staff: [] as unknown[],
    allStaff: [] as unknown[],
    searchQuery: "",
    isLoadingStaff: false,
    isStaffError: false,
    isModalOpen: false,
    formData: { email: "", role: "cook" },
    removeTarget: null,
  },
}));
vi.mock("@/hooks/use-team-management", () => ({
  useTeamManagement: () => h.team,
}));
vi.mock("@/components/protected-route", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/role-badge", () => ({ RoleBadge: () => null }));
vi.mock("@/components/sidebar-menu-management", () => ({ default: () => null }));
vi.mock("@/components/notifications/notification-bell", () => ({
  NotificationBell: () => null,
}));
vi.mock("@/components/store-setup-notice", () => ({
  StoreSetupNotice: () => null,
}));

const initialAuth = useAuthStore.getState();

beforeEach(() => {
  useAuthStore.setState({
    user: { id: "u-owner", name: "Dono", role: "owner" } as never,
  });
  h.team.staff = [COOK];
  h.team.allStaff = [COOK];
  stubLayout();
});

afterEach(() => {
  useAuthStore.setState(initialAuth, true);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda da Equipe", () => {
  it("todo item marcado na tela tem explicação, e o contrário também", () => {
    render(<TeamManagementPage />);
    expect(targetsOnPage()).toEqual(targetsOf(teamGuide));
  });

  it("sem ninguém para remover, explica só o convite e as funções", async () => {
    h.team.staff = [];
    h.team.allStaff = [];
    render(<TeamManagementPage />);
    expect(await openGuideList()).toEqual([
      "Convidar Membro",
      "Gerente",
      "Cozinheiro",
      "Financeiro",
    ]);
  });

  it("os textos seguem as regras", () => expectGuideRules(teamGuide));
});
