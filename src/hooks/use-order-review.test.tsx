import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CompanyReview, CompanyReviewsSummary } from "@/services/api";

/**
 * O `GET /reviews` é público: o proxy deixa o navegador guardar a resposta
 * (`private, max-age=20, stale-while-revalidate=100`) e o `POST`/`PUT` vai
 * para outra URL, então não a descarta (LDMF-597). O mock reproduz isso: sem
 * `fresh`, devolve a lista que o "navegador" guardou na primeira consulta;
 * com `fresh`, vai ao "back" e troca a lista guardada.
 */
const api = vi.hoisted(() => {
  const state = {
    server: [] as CompanyReview[],
    browserCache: null as CompanyReview[] | null,
    freshFails: false,
  };
  const summary = (data: CompanyReview[]) => ({
    success: true,
    data: {
      data: data.map((review) => ({ ...review })),
      average: data.length ? data.reduce((sum, r) => sum + r.rating, 0) / data.length : 0,
      total: data.length,
    },
  });
  return {
    state,
    getByCompany: vi.fn(async (_companyId: string, options?: { fresh?: boolean }) => {
      if (options?.fresh) {
        if (state.freshFails) return { success: false, message: "Falha de rede" };
        state.browserCache = [...state.server];
      } else if (!state.browserCache) {
        state.browserCache = [...state.server];
      }
      return summary(state.browserCache);
    }),
    create: vi.fn(),
    update: vi.fn(),
  };
});

vi.mock("@/services/api", () => ({
  apiService: {
    reviews: { getByCompany: api.getByCompany, create: api.create, update: api.update },
  },
}));

const { useOrderReview } = await import("./use-order-review");

const USER = "u1";
const COMPANY = "c1";

function review(overrides: Partial<CompanyReview> = {}): CompanyReview {
  return {
    id: "r1",
    rating: 4,
    comment: "Chegou quente",
    author: { id: USER, name: "Cliente Teste" },
    created_at: "2026-12-05T12:00:00.000Z",
    ...overrides,
  };
}

function renderReview(companyId: string = COMPANY) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
  });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const rendered = renderHook(
    ({ companyId }: { companyId: string }) =>
      useOrderReview({ orderId: "o1", companyId, userId: USER }),
    { wrapper: Wrapper, initialProps: { companyId } },
  );
  return { ...rendered, queryClient };
}

beforeEach(() => {
  api.state.server = [];
  api.state.browserCache = null;
  api.state.freshFails = false;
  api.getByCompany.mockClear();
  api.create.mockReset().mockImplementation(async (body: { rating: number; comment?: string }) => {
    const created = review({ rating: body.rating, comment: body.comment ?? null });
    api.state.server = [created];
    return { success: true, data: created };
  });
  api.update
    .mockReset()
    .mockImplementation(async (id: string, body: { rating: number; comment: string }) => {
      const updated = review({ id, rating: body.rating, comment: body.comment });
      api.state.server = api.state.server.map((r) => (r.id === id ? updated : r));
      return { success: true, data: updated };
    });
});

describe("useOrderReview - lista depois de salvar (LDMF-597)", () => {
  it("depois de enviar, o card já tem a avaliação, mesmo com a lista do navegador atrasada", async () => {
    const { result, queryClient } = renderReview();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.myReview).toBeNull();

    await act(async () => {
      await result.current.submit({ rating: 4, comment: "Chegou quente" });
    });

    await waitFor(() => expect(result.current.myReview?.id).toBe("r1"));
    expect(result.current.myReview?.rating).toBe(4);
    // A lista nova vem da rede e vai para o cache que a página da loja usa.
    expect(api.getByCompany).toHaveBeenCalledWith(COMPANY, { fresh: true });
    await waitFor(() =>
      expect(
        queryClient.getQueryData<CompanyReviewsSummary>(["company-reviews", COMPANY])?.total,
      ).toBe(1),
    );
  });

  it("o segundo envio vira PUT da mesma avaliação, em vez de outro POST (que dava 409)", async () => {
    const { result } = renderReview();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.submit({ rating: 4, comment: "" });
    });
    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Mudei de ideia" });
    });

    expect(api.create).toHaveBeenCalledTimes(1);
    expect(api.update).toHaveBeenCalledWith("r1", { rating: 5, comment: "Mudei de ideia" });
    await waitFor(() => expect(result.current.myReview?.rating).toBe(5));
  });

  it("sem a lista nova (falha de rede), segue com a avaliação devolvida pelo envio", async () => {
    api.state.freshFails = true;
    const { result } = renderReview();
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.submit({ rating: 3, comment: "" });
    });

    await waitFor(() => expect(result.current.myReview?.id).toBe("r1"));
    expect(result.current.myReview?.rating).toBe(3);
  });

  it("editar mostra a nota nova, não a guardada pelo navegador", async () => {
    api.state.server = [review({ rating: 2, comment: "Demorou" })];
    const { result } = renderReview();
    await waitFor(() => expect(result.current.myReview?.rating).toBe(2));

    await act(async () => {
      await result.current.submit({ rating: 5, comment: "Demorou, mas estava ótimo" });
    });

    expect(api.update).toHaveBeenCalledWith("r1", {
      rating: 5,
      comment: "Demorou, mas estava ótimo",
    });
    await waitFor(() => expect(result.current.myReview?.rating).toBe(5));
    expect(result.current.myReview?.comment).toBe("Demorou, mas estava ótimo");
  });

  it("a avaliação salva numa loja não aparece no pedido de outra loja", async () => {
    const { result, rerender } = renderReview();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await result.current.submit({ rating: 4, comment: "" });
    });
    await waitFor(() => expect(result.current.myReview?.id).toBe("r1"));

    // Mesma tela, outro pedido (outra loja, sem avaliação desta conta).
    api.state.server = [];
    api.state.browserCache = null;
    rerender({ companyId: "c2" });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.myReview).toBeNull();
  });
});
