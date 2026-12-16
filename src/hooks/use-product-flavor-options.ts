import {
  apiService,
  type ProductFlavorOptionsResponse,
} from "@/services/api";
import { useQuery } from "@tanstack/react-query";

/**
 * Sabores combináveis para o tamanho escolhido de uma pizza (público, LDMF-602).
 * Só consulta quando o tamanho aceita mais de 1 sabor (`maxFlavors > 1`).
 */
export function useProductFlavorOptions(
  productId: string | null | undefined,
  variationId: string | null | undefined,
  maxFlavors?: number,
) {
  const enabled =
    Boolean(productId) &&
    Boolean(variationId) &&
    (maxFlavors === undefined || maxFlavors > 1);

  return useQuery<ProductFlavorOptionsResponse | null>({
    queryKey: ["product-flavor-options", productId, variationId],
    queryFn: async () => {
      if (!productId || !variationId) return null;
      const response = await apiService.getProductFlavorOptions(
        productId,
        variationId,
      );
      if (!response.success || !response.data) return null;
      return response.data;
    },
    enabled,
    staleTime: 60_000,
    retry: false,
  });
}
