import { useQuery } from "@tanstack/react-query";
import { creditKeys } from "./keys";
import {
  getCreditById,
  getCreditInstallments,
  getCredits,
  getCreditsByCustomer,
} from "./api";

// useCredits = usarCreditos: consulta la lista de creditos con filtros.
export const useCredits = (
  status?: string,
  search?: string,
  page = 1,
  limit = 20,
  enabled = true,
) => {
  return useQuery({
    queryKey: creditKeys.list(status, search, page, limit),
    queryFn: () => getCredits(status, search, page, limit),
    enabled,
  });
};

// useCredit = usarCredito: consulta un credito por id.
export const useCredit = (id: string) => {
  return useQuery({
    queryKey: creditKeys.detail(id),
    queryFn: () => getCreditById(id),
    enabled: !!id,
  });
};

// useCreditInstallments = usarPagosSemanales: consulta el plan semanal de un credito.
export const useCreditInstallments = (id: string) => {
  return useQuery({
    queryKey: creditKeys.installments(id),
    queryFn: () => getCreditInstallments(id),
    enabled: !!id,
  });
};

// useCreditsByCustomer = usarCreditosPorCliente: créditos AGRUPADOS por
// cliente, paginados por cliente (grupos completos con totales reales).
export const useCreditsByCustomer = (
  status?: string,
  search?: string,
  page = 1,
  limit = 20,
  enabled = true,
) => {
  return useQuery({
    queryKey: creditKeys.byCustomer(status, search, page, limit),
    queryFn: () => getCreditsByCustomer(status, search, page, limit),
    enabled,
  });
};
