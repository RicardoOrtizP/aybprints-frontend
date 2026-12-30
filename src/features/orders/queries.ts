import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { HistoryFilters, OrdersFilters } from "./types";
import { orderKeys, orderPaymentKeys, orderPaymentsKeys } from "./keys";
import {
  getCustomerByPhone,
  getItemsRanking,
  getOrderById,
  getOrderReceipt,
  getOrders,
  getOrdersHistory,
  searchCustomers,
} from "./api";
import { notificationKeys } from "../notifications/keys";
import { cashKeys } from "../cash/keys";
import { dashboardKeys } from "../dashboard/keys";
import {
  cancelOrder,
  getOrderPayments,
  registerOrderPayment,
} from "./payment-api";
import type {
  CancelOrderRefundInput,
  RegisterOrderPaymentInput,
} from "./payment-types";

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

//----------------------------------------------------------- Payment queries------------------------------------
// useOrderPayments = usarHistorialDePagos: abonos y devoluciones de la
// orden. `enabled` permite pedirlo solo cuando el diálogo está abierto.
/*export const useOrderPayments = (orderId: string | null, enabled = true) => {
  return useQuery({
    queryKey: orderPaymentKeys.history(orderId ?? ""),
    queryFn: () => getOrderPayments(orderId as string),
    enabled: enabled && !!orderId,
  });
};*/

// invalidateOrderMoney = invalidarDineroDeLaOrden: todo lo que cambia
// cuando entra o sale dinero de una orden (abono o devolución).
const invalidateOrderMoney = (
  queryClient: ReturnType<typeof useQueryClient>,
  orderId: string,
) => {
  queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
  queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) });
  queryClient.invalidateQueries({
    queryKey: orderPaymentKeys.history(orderId),
  });
  queryClient.invalidateQueries({ queryKey: cashKeys.all });
  queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
};

// useRegisterOrderPayment = usarRegistrarAbono: registra el abono e
// invalida órdenes, historial, caja y dashboard.
export const useRegisterOrderPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      input,
    }: {
      orderId: string;
      input: RegisterOrderPaymentInput;
    }) => registerOrderPayment(orderId, input),
    onSuccess: (_data, { orderId }) => {
      invalidateOrderMoney(queryClient, orderId);
    },
  });
};

// useCancelOrder = usarCancelarOrden: cancela (con devolución opcional)
// e invalida lo mismo que el abono + notificaciones, porque cancelar
// resuelve los faltantes de stock de la orden.
export const useCancelOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      refund,
    }: {
      orderId: string;
      refund?: CancelOrderRefundInput;
    }) => cancelOrder(orderId, refund),
    onSuccess: (_data, { orderId }) => {
      invalidateOrderMoney(queryClient, orderId);
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
};

// useOrderPayments = usarPagosOrden: historial de pagos de una orden
// (abonos, devoluciones y abonos a crédito) para el detalle y el
// recibo. Sin id no consulta.
export const useOrderPayments = (orderId: string | null | undefined) =>
  useQuery({
    queryKey: orderPaymentsKeys.history(orderId ?? ""),
    queryFn: () => getOrderPayments(orderId as string),
    enabled: !!orderId,
  });
