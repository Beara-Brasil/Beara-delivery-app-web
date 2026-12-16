import {
  apiService,
  type CreateIngredientRequest,
  type Ingredient,
  type ProductRecipeResponse,
  type SaveProductRecipeRequest,
  type UpdateIngredientRequest,
} from "@/services/api";
import { getErrorMessage } from "@/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const INGREDIENTS_QUERY_KEY = ["ingredients"] as const;

export const productRecipeQueryKey = (productId: string | null) =>
  ["product-recipe", productId] as const;

export function useIngredients(enabled = true) {
  return useQuery<Ingredient[]>({
    queryKey: INGREDIENTS_QUERY_KEY,
    queryFn: async () => {
      const response = await apiService.ingredients.getAll();
      if (!response.success) {
        throw new Error(response.message || "Erro ao carregar ingredientes");
      }
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled,
    staleTime: 30_000,
  });
}

export function useCreateIngredient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateIngredientRequest) => {
      const response = await apiService.ingredients.create(data);
      if (!response.success || !response.data) {
        throw new Error(response.message || "Erro ao criar ingrediente");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INGREDIENTS_QUERY_KEY });
      toast.success("Ingrediente criado com sucesso!");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Erro ao criar ingrediente"));
    },
  });
}

export function useUpdateIngredient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: UpdateIngredientRequest;
    }) => {
      const response = await apiService.ingredients.update(id, data);
      if (!response.success || !response.data) {
        throw new Error(response.message || "Erro ao atualizar ingrediente");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INGREDIENTS_QUERY_KEY });
      toast.success("Ingrediente atualizado com sucesso!");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Erro ao atualizar ingrediente"));
    },
  });
}

export function useDeleteIngredient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const response = await apiService.ingredients.delete(id);
      if (!response.success) {
        if (response.status === 409) {
          throw new Error(
            response.message ||
              "Este ingrediente está em uso em uma receita ou massa e não pode ser excluído.",
          );
        }
        throw new Error(response.message || "Erro ao remover ingrediente");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INGREDIENTS_QUERY_KEY });
      toast.success("Ingrediente removido!");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Erro ao remover ingrediente"));
    },
  });
}

export function useProductRecipe(productId: string | null) {
  return useQuery<ProductRecipeResponse>({
    queryKey: productRecipeQueryKey(productId),
    queryFn: async () => {
      if (!productId) return { items: [] };
      const response = await apiService.getProductRecipe(productId);
      if (!response.success) {
        throw new Error(response.message || "Erro ao carregar receita");
      }
      const raw = response.data;
      if (Array.isArray(raw)) {
        return { productId, items: raw };
      }
      return {
        productId,
        items: Array.isArray(raw?.items) ? raw.items : [],
      };
    },
    enabled: Boolean(productId),
    staleTime: 30_000,
  });
}

export function useSaveProductRecipe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      productId,
      data,
    }: {
      productId: string;
      data: SaveProductRecipeRequest;
    }) => {
      const response = await apiService.saveProductRecipe(productId, data);
      if (!response.success) {
        throw new Error(response.message || "Erro ao salvar receita");
      }
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: productRecipeQueryKey(variables.productId),
      });
      toast.success("Receita salva com sucesso!");
    },
    onError: (err) => {
      toast.error(getErrorMessage(err, "Erro ao salvar receita"));
    },
  });
}
