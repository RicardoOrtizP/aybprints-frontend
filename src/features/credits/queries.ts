import { useQuery } from "@tanstack/react-query";
import { creditKeys } from "./keys";
import {
  getCreditById,
  getCreditCorte,
  getCredits,
  getCreditsByCustomer,
} from "./api";
import type { CreditsFilters } from "./types";
/*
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
// export const useCredit = (id: string) => {
//   return useQuery({
//     queryKey: creditKeys.detail(id),
//     queryFn: () => getCreditById(id),
//     enabled: !!id,
//   });
// };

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

// useCreditCorte = usarCorteDeCreditos: consulta el corte de sábado
// (resumen + clientes con saldo, vencidos primero).
export const useCreditCorte = () => {
  return useQuery({
    queryKey: creditKeys.corte(),
    queryFn: getCreditCorte,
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
*/

// useCredit = usarCredito: consulta un credito por id.
export const useCredit = (id: string) => {
  return useQuery({
    queryKey: creditKeys.detail(id),
    queryFn: () => getCreditById(id),
    enabled: !!id,
  });
};

// ---------------------------------------------------------------------------
// Listados con ordenamiento + rango de fechas (2026-12-24).
//
// Firma NUEVA (la que debe usar CreditsPage): un solo objeto de
// filtros + enabled opcional, igual que useOrders({ ... }):
//   useCredits({ status, search, page, limit: PAGE_SIZE,
//                sortBy, sortOrder, from, to }, grouping === 'individual')
//   useCreditsByCustomer({ ...los mismos filtros... },
//                        grouping === 'by-customer')
//
// Firma VIEJA (compatibilidad, sigue funcionando tal cual):
//   useCredits(status, search, page, limit, enabled)
//   useCreditsByCustomer(status, search, page, limit, enabled)
// Con la firma vieja el orden queda en el default del backend
// (fecha de creación DESC, sin fechas), como antes del cambio.
// ---------------------------------------------------------------------------

// normalizeCreditsArgs = normalizarArgumentos: acepta la firma vieja
// posicional o la nueva de objeto y siempre devuelve
// { filters, enabled } con los defaults puestos (page 1, limit 10,
// sortBy 'createdAt', sortOrder 'DESC', from/to '' = sin filtro).
// Poner los defaults aquí hace que la queryKey sea estable: pedir
// sin sortBy y pedir con sortBy 'createdAt' es la MISMA clave.
const normalizeCreditsArgs = (
  args:
    | [CreditsFilters?, boolean?]
    | [string?, string?, number?, number?, boolean?],
): { filters: Required<CreditsFilters>; enabled: boolean } => {
  const [first, second, third, fourth, fifth] = args;
  const raw: CreditsFilters =
    typeof first === "object" && first !== null
      ? first
      : {
          status: (first as string | undefined) ?? "",
          search: (second as string | undefined) ?? "",
          page: third ?? 1,
          limit: fourth ?? 10,
        };
  const enabled =
    typeof first === "object" && first !== null
      ? ((second as boolean | undefined) ?? true)
      : (fifth ?? true);
  return {
    filters: {
      status: raw.status ?? "",
      search: raw.search ?? "",
      page: raw.page ?? 1,
      limit: raw.limit ?? 10,
      sortBy: raw.sortBy ?? "createdAt",
      sortOrder: raw.sortOrder ?? "DESC",
      from: raw.from ?? "",
      to: raw.to ?? "",
    },
    enabled,
  };
};

// useCredits = usarCreditos: listado individual paginado, ordenado y
// filtrado por fechas según los filtros (ver firmas arriba).
export function useCredits(
  filters?: CreditsFilters,
  enabled?: boolean,
): ReturnType<typeof useCreditsQuery>;
export function useCredits(
  status?: string,
  search?: string,
  page?: number,
  limit?: number,
  enabled?: boolean,
): ReturnType<typeof useCreditsQuery>;
export function useCredits(
  ...args:
    | [CreditsFilters?, boolean?]
    | [string?, string?, number?, number?, boolean?]
) {
  return useCreditsQuery(args);
}

// useCreditsQuery = consultaDeCreditos: la implementación real de
// useCredits (separada solo para que las sobrecargas de arriba
// compartan el tipo de retorno).
const useCreditsQuery = (
  args:
    | [CreditsFilters?, boolean?]
    | [string?, string?, number?, number?, boolean?],
) => {
  const { filters, enabled } = normalizeCreditsArgs(args);
  return useQuery({
    queryKey: creditKeys.list(filters),
    queryFn: () => getCredits(filters),
    enabled,
  });
};

// useCreditsByCustomer = usarCreditosPorCliente: listado agrupado
// por cliente, con los mismos filtros, orden y fechas que el
// individual (mismas dos firmas que useCredits).
export function useCreditsByCustomer(
  filters?: CreditsFilters,
  enabled?: boolean,
): ReturnType<typeof useCreditsByCustomerQuery>;
export function useCreditsByCustomer(
  status?: string,
  search?: string,
  page?: number,
  limit?: number,
  enabled?: boolean,
): ReturnType<typeof useCreditsByCustomerQuery>;
export function useCreditsByCustomer(
  ...args:
    | [CreditsFilters?, boolean?]
    | [string?, string?, number?, number?, boolean?]
) {
  return useCreditsByCustomerQuery(args);
}

// useCreditsByCustomerQuery = consultaPorCliente: implementación
// real de useCreditsByCustomer (ver useCreditsQuery).
const useCreditsByCustomerQuery = (
  args:
    | [CreditsFilters?, boolean?]
    | [string?, string?, number?, number?, boolean?],
) => {
  const { filters, enabled } = normalizeCreditsArgs(args);
  return useQuery({
    queryKey: creditKeys.byCustomer(filters),
    queryFn: () => getCreditsByCustomer(filters),
    enabled,
  });
};

export const useCreditCorte = (enabled = true) =>
  useQuery({
    queryKey: creditKeys.corte(),
    queryFn: getCreditCorte,
    enabled,
  });
