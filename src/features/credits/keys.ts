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
export const creditKeys = {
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
  detail: (id: string) => [...creditKeys.details(), id] as const,
  installments: (id: string) =>
    [...creditKeys.all, "installments", id] as const,
};
