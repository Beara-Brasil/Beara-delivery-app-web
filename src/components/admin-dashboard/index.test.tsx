import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiService } from "@/services/api";
import { AdminDashboard } from "./index";

vi.mock("@/contexts/auth-provider", () => ({
  useAuth: () => ({ logout: vi.fn() }),
}));

const renderDashboard = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <AdminDashboard />
    </QueryClientProvider>,
  );

describe("AdminDashboard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("mostra a comissão e as empresas cadastradas", async () => {
    vi.spyOn(apiService.admin, "getOverview").mockResolvedValue({
      success: true,
      data: { totalCompanies: 1, onlineOrders: 2, onlineVolume: 160, commission: 8 },
    });
    vi.spyOn(apiService.admin, "getCompanies").mockResolvedValue({
      success: true,
      data: {
        data: [
          {
            id: "c1",
            tradeName: "Loja Exemplo",
            legalName: "Loja Exemplo LTDA",
            cnpj: "00000000000100",
            status: "active",
            created_at: "2026-12-01T12:00:00.000Z",
            owner: { name: "Pessoa Teste", email: "dono@exemplo.test" },
            onlineOrders: 2,
            onlineVolume: 160,
            commission: 8,
          },
        ],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      },
    });

    renderDashboard();

    expect(await screen.findByText("Loja Exemplo")).toBeInTheDocument();
    expect(screen.getByText("Seu lucro (comissão)")).toBeInTheDocument();
    expect(screen.getAllByText(/R\$\s8,00/)).toHaveLength(2);
  });

  it("mostra o erro do back", async () => {
    const failure = { success: false, message: "Acesso restrito à administração." };
    vi.spyOn(apiService.admin, "getOverview").mockResolvedValue(failure);
    vi.spyOn(apiService.admin, "getCompanies").mockResolvedValue(failure);

    renderDashboard();

    expect(await screen.findByRole("alert")).toHaveTextContent("Acesso restrito");
  });
});
