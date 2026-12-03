import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * O mock da cozinha (`NEXT_PUBLIC_KITCHEN_MOCK`) nunca liga na produção da
 * Vercel (LDMF-556). A chave é lida quando o módulo carrega, então cada caso
 * recarrega o módulo com as variáveis do cenário.
 */

const getCompanyOrdersByStatus = vi.fn();
const mockFetchOrdersByStatus = vi.fn();

vi.mock("@/services/api", () => ({
  apiService: { orders: { getCompanyOrdersByStatus } },
}));
vi.mock("@/mocks/mock-orders", () => ({ mockFetchOrdersByStatus }));

async function loadKitchen(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return import("./kitchen");
}

describe("mock da cozinha (LDMF-556)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    getCompanyOrdersByStatus.mockReset();
    mockFetchOrdersByStatus.mockReset();
  });

  it("com a variável ligada fora da produção, usa o mock", async () => {
    mockFetchOrdersByStatus.mockReturnValue({ data: [], meta: {} });
    const kitchen = await loadKitchen({
      NEXT_PUBLIC_KITCHEN_MOCK: "true",
      NEXT_PUBLIC_VERCEL_ENV: "preview",
    });

    await kitchen.fetchKitchenOrdersByStatus("ORDERED" as never, {
      page: 1,
      limit: 10,
    });

    expect(mockFetchOrdersByStatus).toHaveBeenCalled();
    expect(getCompanyOrdersByStatus).not.toHaveBeenCalled();
  });

  it("na produção da Vercel, ignora a variável e chama o back", async () => {
    getCompanyOrdersByStatus.mockResolvedValue({
      success: true,
      data: { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } },
    });
    const kitchen = await loadKitchen({
      NEXT_PUBLIC_KITCHEN_MOCK: "true",
      NEXT_PUBLIC_VERCEL_ENV: "production",
    });

    await kitchen.fetchKitchenOrdersByStatus("ORDERED" as never, {
      page: 1,
      limit: 10,
    });

    expect(mockFetchOrdersByStatus).not.toHaveBeenCalled();
    expect(getCompanyOrdersByStatus).toHaveBeenCalled();
  });
});
