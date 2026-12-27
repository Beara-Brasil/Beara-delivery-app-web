import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  expectGuideRules,
  openGuideList,
  stubLayout,
  targetsOf,
  targetsOnPage,
} from "@/components/bili-guide/guide-test-utils";
import { useAuthStore } from "@/stores";

import { settingsGuide } from "./guide";
import SettingsPage from "./page";

vi.mock("./mercado-pago-connection", () => ({
  MercadoPagoConnection: () => null,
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
const loginAs = (role: string) =>
  useAuthStore.setState({ user: { id: "u1", name: "Teste", role } as never });

beforeEach(stubLayout);

afterEach(() => {
  useAuthStore.setState(initialAuth, true);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda de Configurações", () => {
  it("todo item marcado na tela tem explicação, e o contrário também", () => {
    loginAs("owner");
    render(<SettingsPage />);
    expect(targetsOnPage()).toEqual(targetsOf(settingsGuide));
  });

  it("o perfil financeiro não vê o Mercado Pago, nem na tela nem na ajuda", async () => {
    loginAs("financial");
    render(<SettingsPage />);
    expect(await openGuideList()).not.toContain(
      "Pagamento Online (Mercado Pago)",
    );
  });

  it("os textos seguem as regras", () => expectGuideRules(settingsGuide));
});
