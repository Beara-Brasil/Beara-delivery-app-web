import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { restaurantOpeningHoursKey } from "@/hooks/use-opening-hours";
import { useCompanyProducts } from "@/hooks/use-products";
import { buildStoreSetupSteps, type StoreSetupStep } from "@/lib/store-setup";
import { apiService } from "@/services/api";
import { getRestaurant } from "@/services/restaurant";
import { useAuthStore } from "@/stores/auth-store";
import { isManagementRole } from "@/utils/role-helpers";

/**
 * Endereço e Mercado Pago mudam em outras telas (Perfil, Configurações, volta
 * do Mercado Pago) que não avisam este cache. Por isso a loja é conferida de
 * novo ao abrir cada tela, se a última busca tiver mais de 30 s. Cardápio e
 * horário já são atualizados pelas próprias telas quando salvam.
 */
const RECHECK_AFTER_MS = 30 * 1000;

export interface StoreSetupState {
  /** Loja da pessoa logada (a mesma regra de `companyId || id` do resto do app). */
  companyId: string;
  steps: StoreSetupStep[];
  doneCount: number;
  pendingCount: number;
}

/**
 * Passos do cadastro da loja de quem está logado, para o aviso "Cadastro
 * incompleto". Só busca para dono, gerente e admin.
 *
 * Devolve `null` enquanto carrega, se alguma busca falhar ou se a pessoa
 * não for da gerência: na dúvida o aviso não aparece, em vez de cobrar um
 * passo que talvez já esteja feito.
 */
export function useStoreSetup(): StoreSetupState | null {
  const { user } = useAuthStore();
  const role = user?.role;
  const enabled = isManagementRole(role);
  const companyId = enabled ? user?.companyId || user?.id || null : null;

  const restaurantQuery = useQuery({
    queryKey: ["restaurant", companyId],
    queryFn: () => getRestaurant(companyId!),
    enabled: !!companyId,
    staleTime: RECHECK_AFTER_MS,
    refetchOnMount: true,
  });

  const productsQuery = useCompanyProducts(companyId);

  // Mesma chave do status público que a página da loja usa, mas sem o
  // ciclo de 1 em 1 minuto dela: aqui só interessa se há dia salvo.
  const openingHoursQuery = useQuery({
    queryKey: restaurantOpeningHoursKey(companyId),
    queryFn: async () => {
      const response = await apiService.openingHours.getByCompany(companyId!);
      if (!response.success) {
        throw new Error(response.message || "Erro ao carregar o status");
      }
      return response.data;
    },
    enabled: !!companyId,
  });

  const restaurant = restaurantQuery.data;
  const products = productsQuery.data;
  const openingHours = openingHoursQuery.data;

  return useMemo(() => {
    if (!companyId || !restaurant || !products || openingHours === undefined) {
      return null;
    }
    if (
      restaurantQuery.isError ||
      productsQuery.isError ||
      openingHoursQuery.isError
    ) {
      return null;
    }

    const steps = buildStoreSetupSteps({
      productCount: products.length,
      restaurant,
      openingHours,
      role,
    });
    const doneCount = steps.filter((step) => step.done).length;

    return {
      companyId,
      steps,
      doneCount,
      pendingCount: steps.length - doneCount,
    };
  }, [
    companyId,
    restaurant,
    products,
    openingHours,
    role,
    restaurantQuery.isError,
    productsQuery.isError,
    openingHoursQuery.isError,
  ]);
}
