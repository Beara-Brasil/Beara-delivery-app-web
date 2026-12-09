import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  apiService,
  toPaginated,
  type AdminCompaniesParams,
  type AdminPeriodParams,
} from "@/services/api";

export function useAdminOverview(period: AdminPeriodParams) {
  return useQuery({
    queryKey: ["admin", "overview", period],
    queryFn: async () => {
      const response = await apiService.admin.getOverview(period);
      if (!response.success || !response.data) {
        throw new Error(response.message || "Erro ao carregar o resumo.");
      }
      return response.data;
    },
  });
}

export function useAdminCompanies(params: AdminCompaniesParams) {
  return useQuery({
    queryKey: ["admin", "companies", params],
    queryFn: async () => {
      const response = await apiService.admin.getCompanies(params);
      if (!response.success || !response.data) {
        throw new Error(response.message || "Erro ao carregar as empresas.");
      }
      return toPaginated(response.data, params);
    },
    placeholderData: keepPreviousData,
  });
}
