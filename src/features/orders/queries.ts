import { useQuery } from "@tanstack/react-query";
import type { HistoryFilters, OrdersFilters } from "./types";
import { orderKeys } from "./keys";
import {
  getCustomerByPhone,
  getItemsRanking,
  getOrderById,
  getOrderReceipt,
  getOrders,
  getOrdersHistory,
  searchCustomers,
} from "./api";

export const useOrders = (filters: OrdersFilters = {}) => {
  return useQuery({
    queryKey: orderKeys.list(filters),
    queryFn: () => getOrders(filters),
  });
};
// useOrder , consulta una orden por id solo si hay id
export const useOrder = (id: string) => {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => getOrderById(id),
    enabled: !!id,
  });
};
// useCustomerByPhone, busca el cliente por telefono al salir del campo (solo si enabled)
export const useCustomerByPhone = (phone: string, enabled: boolean) => {
  return useQuery({
    queryKey: orderKeys.customerByPhone(phone),
    queryFn: () => getCustomerByPhone(phone),
    enabled: enabled && phone.trim().length >= 8,
    staleTime: 0,
  });
};

// useCustomerSearch, busca clientes mientras se escribe
export const useCustomerSearch = (search: string) => {
  return useQuery({
    queryKey: orderKeys.customerSearch(search),
    queryFn: () => searchCustomers(search),
    enabled: search.trim().length >= 2,
  });
};

// export const useItemsRanking = (from: string, to: string, limit: number) => {
//   return useQuery({
//     queryKey: orderKeys.ranking(from, to, limit),
//     queryFn: () => getItemsRanking(from, to, limit),
//     enabled: !!from && !!to,
//   });
// };

// useOrdersHistory = usarHistorialDeOrdenes: historial paginado; la clave incluye los filtros.
export const useOrdersHistory = (filters: HistoryFilters) => {
  return useQuery({
    queryKey: orderKeys.history(filters),
    queryFn: () => getOrdersHistory(filters),
  });
};

/** Recibo bajo demanda: se dispara solo al pulsar "Ver recibo". */
// useOrderReceipt = usarReciboDeOrden: recibo bajo demanda, solo al pulsar "Ver recibo".
export const useOrderReceipt = (id: string, enabled: boolean) => {
  return useQuery({
    queryKey: orderKeys.receipt(id),
    queryFn: () => getOrderReceipt(id),
    enabled: enabled && !!id,
    staleTime: 0,
  });
};

// useItemsRanking = usarRankingDeArticulos: ranking de articulos por rango de fechas y top N.
// onlyCustom = solo campo abierto: true trae unicamente los articulos
// personalizados (sin productId), sin los del catalogo.
export const useItemsRanking = (
  from: string,
  to: string,
  limit: number,
  onlyCustom = false,
) => {
  return useQuery({
    queryKey: orderKeys.ranking(from, to, limit, onlyCustom),
    queryFn: () => getItemsRanking(from, to, limit, onlyCustom),
    enabled: !!from && !!to,
  });
};
