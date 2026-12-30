// ---------------------------------------------------------------------------
// creditKeys = claves de cache de creditos (TanStack Query)
// Lista, detalle por id y plan semanal por id, para invalidar cada
// parte por separado al registrar un abono.
// ---------------------------------------------------------------------------
/*
export const creditKeys = {
  all: ["ords", "credits"] as const,
  lists: () => [...creditKeys.all, "list"] as const,
  list: (status?: string, search?: string) =>
    [...creditKeys.lists(), status ?? "", search ?? ""] as const,
  details: () => [...creditKeys.all, "detail"] as const,
  detail: (id: string) => [...creditKeys.details(), id] as const,
  installments: (id: string) =>
    [...creditKeys.all, "installments", id] as const,
};
*/
// creditKeys = claves de cache de creditos (TanStack Query)
/*export const creditKeys = {
  all: ["imprenta", "credits"] as const,
  lists: () => [...creditKeys.all, "list"] as const,
  // list = créditos individuales (un crédito por pedido), paginados por crédito.
  list: (status?: string, search?: string, page = 1, limit = 20) =>
    [...creditKeys.lists(), status ?? "", search ?? "", page, limit] as const,
  // byCustomer = créditos agrupados por cliente, paginados por cliente.
  // Vive bajo lists() para que el abono (que invalida lists()) refresque
  // también esta vista.
  byCustomer: (status?: string, search?: string, page = 1, limit = 20) =>
    [
      ...creditKeys.lists(),
      "by-customer",
      status ?? "",
      search ?? "",
      page,
      limit,
    ] as const,
  details: () => [...creditKeys.all, "detail"] as const,
  // corte = corte de sábado (GET /credits/corte): resumen + clientes
  // con saldo, vencidos primero.
  corte: () => [...creditKeys.all, "corte"] as const,
  detail: (id: string) => [...creditKeys.details(), id] as const,
  installments: (id: string) =>
    [...creditKeys.all, "installments", id] as const,
};*/

import type { CreditsFilters } from "./types";

export const creditKeys = {
  all: ["credits"] as const,
  // lists = listas: prefijo de TODOS los listados (individual y por
  // cliente, con cualquier filtro/orden/fechas). Invalidar este
  // prefijo (mutations.ts, al abonar) refresca ambas vistas.
  lists: () => [...creditKeys.all, "list"] as const,
  // list = listaIndividual: la clave lleva los filtros completos
  // (estatus, búsqueda, página, orden y fechas), así cada
  // combinación cachea por separado y cambiar el orden no muestra
  // datos del orden anterior.
  list: (filters: CreditsFilters) =>
    [...creditKeys.lists(), "individual", filters] as const,
  // byCustomer = listaPorCliente: igual que list, bajo el mismo
  // prefijo lists() para que el abono la invalide también.
  byCustomer: (filters: CreditsFilters) =>
    [...creditKeys.lists(), "by-customer", filters] as const,
  detail: (id: string) => [...creditKeys.all, "detail", id] as const,
  // corte = corte de sábado (GET /credits/corte): resumen + clientes
  // con saldo, vencidos primero.
  corte: () => [...creditKeys.all, "corte"] as const,
  installments: (id: string) =>
    [...creditKeys.all, "installments", id] as const,
};
