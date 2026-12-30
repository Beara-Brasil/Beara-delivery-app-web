import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  expectGuideRules,
  expectStepTarget,
  openGuideList,
  stubLayout,
  targetsOf,
  targetsOnPage,
} from "@/components/bili-guide/guide-test-utils";

import { companyProfileGuide } from "./guide";
import CompanyProfilePage from "./page";

// Referências estáveis (mock com identidade nova a cada render causa laço).
const h = vi.hoisted(() => ({
  profile: {
    user: { id: "u1", companyId: "c1", role: "owner" },
    isMounted: true,
    isLoadingProfile: false,
    formData: { tradeName: "Loja de teste", legalName: "", cnpj: "", phone: "" },
    companySpecialties: [],
    specialtyDraft: ["", "", ""],
    storeAddress: null,
    passwordData: {},
    passwordErrors: [],
    formatZipCode: (value: string) => value,
  },
  hours: {
    hours: [],
    persistedDays: [],
    hasChanges: true,
    isOpenNow: false as boolean | null,
    linkedToCashRegister: true,
  },
  payments: { selected: ["CASH"], hasChanges: false },
  specialties: { data: [{ id: "s1", name: "Pizzaria" }] },
}));
vi.mock("@/hooks/use-company-profile-management", () => ({
  MAX_SPECIALTIES: 3,
  useCompanyProfileManagement: () => h.profile,
}));
vi.mock("@/hooks/use-opening-hours", () => ({
  useCompanyOpeningHours: () => h.hours,
}));
vi.mock("@/hooks/use-company-accepted-payment-methods", () => ({
  useCompanyAcceptedPaymentMethods: () => h.payments,
}));
vi.mock("@/hooks/use-specialties", () => ({
  useSpecialties: () => h.specialties,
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

beforeEach(() => {
  Object.assign(h.hours, {
    hours: [],
    hasChanges: true,
    isOpenNow: false,
    linkedToCashRegister: true,
  });
  stubLayout();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Ajuda do Perfil da Empresa", () => {
  it("todo item marcado na tela tem explicação, e o contrário também", () => {
    render(<CompanyProfilePage />);
    expect(targetsOnPage()).toEqual(targetsOf(companyProfileGuide));
  });

  it("o horário é sempre o último, com o aviso de que abre a loja", async () => {
    render(<CompanyProfilePage />);
    expect((await openGuideList()).at(-1)).toBe("Horário de Funcionamento");
    expect(companyProfileGuide.items.at(-1)?.warning).toContain(
      "a loja passa a aceitar pedidos",
    );
  });

  it("sem mudança pendente e sem seguir o caixa, esses itens saem", async () => {
    Object.assign(h.hours, { hasChanges: false, linkedToCashRegister: false });
    render(<CompanyProfilePage />);
    const names = await openGuideList();
    expect(names).not.toContain("Salvar alterações");
    expect(names).not.toContain("Segue o caixa");
  });

  it("os textos seguem as regras", () => expectGuideRules(companyProfileGuide));

  it("os passos de endereço e horário têm lugar na tela", () => {
    Object.assign(h.hours, {
      hours: [1, 2].map((day) => ({ day, label: `Dia ${day}`, isOpen: false })),
    });
    render(<CompanyProfilePage />);
    expect(expectStepTarget("address")).toHaveTextContent("Adicionar Endereço");
    expect(expectStepTarget("hours")).toHaveTextContent("Dia 1");
  });
});
