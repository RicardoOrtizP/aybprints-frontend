import type { HistoryFilters, OrdersFilters } from "./types";

export const orderKeys = {
  all: ["orders"] as const,
  lists: () => [...orderKeys.all, "list"] as const,
  list: (filters: OrdersFilters) => [...orderKeys.lists(), filters] as const,
  details: () => [...orderKeys.all, "detail"] as const,
  detail: (id: string) => [...orderKeys.details(), id] as const,
  receipt: (id: string) => [...orderKeys.all, "receipt", id] as const,
  // ranking: (from: string, to: string, limit: number) =>
  //   [...orderKeys.all, "ranking", from, to, limit] as const,
  ranking: (from: string, to: string, limit: number, onlyCustom = false) =>
    [...orderKeys.all, "ranking", from, to, limit, onlyCustom] as const,
  history: (filters: HistoryFilters) =>
    [...orderKeys.all, "history", filters] as const,
  customers: () => [...orderKeys.all, "customers"] as const,
  customerByPhone: (phone: string) =>
    [...orderKeys.customers(), "by-phone", phone] as const,
  customerSearch: (search: string) =>
    [...orderKeys.customers(), "search", search] as const,
};

export const orderPaymentKeys = {
  all: ["orders", "payments"] as const,
  history: (orderId: string) => [...orderPaymentKeys.all, orderId] as const,
};

export const orderPaymentsKeys = {
  all: ["order-payments"] as const,
  history: (orderId: string) => [...orderPaymentsKeys.all, orderId] as const,
};
