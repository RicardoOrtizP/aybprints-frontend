import { apiClient } from "../../lib/api-client";
import { type Page, unwrapPage } from "../../lib/format";
import type {
  CreateOrderInput,
  Customer,
  HistoryFilters,
  Order,
  OrderReceipt,
  OrdersFilters,
  OrderStatus,
  RankingItem,
  UpdateOrderInput,
  UpdateOrderStatusInput,
} from "./types";

// getCustomerByPhone
export const getCustomerByPhone = async (
  phone: string,
): Promise<Customer | null> => {
  const { data } = await apiClient.get<Customer | null>(
    `/customers/by-phone/${phone}`,
  );
  return data;
};

// searchCustomers - buscar clientes, busca clientes por nombre o telefono
export const searchCustomers = async (search: string): Promise<Customer[]> => {
  const { data } = await apiClient.get<Customer[] | Page<Customer>>(
    "/customers",
    {
      params: { search },
    },
  );
  return Array.isArray(data) ? data : unwrapPage<Customer>(data).data;
};

//getOrders - obtenerOrdenes, lista paginada de ordenes con filtros (staus, busqueda, pagina)
export const getOrders = async (
  filters: OrdersFilters = {},
): Promise<Page<Order>> => {
  const { data } = await apiClient.get<Page<Order> | Order[]>("/orders", {
    params: {
      status: filters.status || undefined,
      search: filters.search || undefined,
      customerId: filters.customerId || undefined,
      sortBy: filters.sortBy || undefined,
      sortOrder: filters.sortOrder || undefined,
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
    },
  });
  return unwrapPage<Order>(data);
};

// getOrderById
export const getOrderById = async (id: string): Promise<Order> => {
  const { data } = await apiClient.get<Order>(`/orders/${id}`);
  return data;
};

export const createOrder = async (input: CreateOrderInput): Promise<Order> => {
  const { data } = await apiClient.post<Order>("/orders", input);
  return data;
};

// updateOrder = actualizarPedido: edita artículos, descuento, notas y fecha
// de entrega prevista (PATCH /orders/:id). El backend rechaza con 422 si el
// nuevo total queda por debajo de lo ya aportado, y con 400 si el estatus
// ya no es editable.
export const updateOrder = async (
  id: string,
  input: UpdateOrderInput,
): Promise<Order> => {
  const { data } = await apiClient.patch<Order>(`/orders/${id}`, input);
  return data;
};

// // updateOrderStatus = actualizarEstatusDeOrden: cambia el estatus de la orden (PATCH /orders/:id/status).
// export const updateOrderStatus = async (
//   id: string,
//   status: OrderStatus,
// ): Promise<Order> => {
//   const { data } = await apiClient.patch<Order>(`/orders/${id}/status`, {
//     status,
//   });
//   return data;
// };

// quoteOrderItems = cotizarArticulosDeOrden: guarda los precios unitarios cotizados de los articulos.
export const quoteOrderItems = async (
  id: string,
  items: { orderItemId: string; unitPriceCents: number }[],
): Promise<Order> => {
  const { data } = await apiClient.patch<Order>(`/orders/${id}/quote`, {
    items,
  });
  return data;
};

// getItemsRanking = obtenerRankingDeArticulos: articulos mas solicitados en un rango de fechas.
// export const getItemsRanking = async (
//   from: string,
//   to: string,
//   limit = 10,
// ): Promise<RankingItem[]> => {
//   const { data } = await apiClient.get<RankingItem[] | Page<RankingItem>>(
//     "/orders/ranking/items",
//     {
//       params: { from, to, limit },
//     },
//   );
//   return Array.isArray(data) ? data : unwrapPage<RankingItem>(data).data;
// };

// getOrdersHistory = obtenerHistorialDeOrdenes: historial paginado con filtros de fecha, estatus y cliente.
export const getOrdersHistory = async (
  filters: HistoryFilters = {},
): Promise<Page<Order>> => {
  const { data } = await apiClient.get<Page<Order> | Order[]>(
    "/orders/history",
    {
      params: {
        from: filters.from || undefined,
        to: filters.to || undefined,
        status: filters.status || undefined,
        customerId: filters.customerId || undefined,
        search: filters.search || undefined,
        page: filters.page ?? 1,
        limit: filters.limit ?? 20,
      },
    },
  );
  return unwrapPage<Order>(data);
};

// getOrderReceipt = obtenerReciboDeOrden: recibo de la orden (texto, URL de WhatsApp y HTML imprimible).
export const getOrderReceipt = async (id: string): Promise<OrderReceipt> => {
  const { data } = await apiClient.get<OrderReceipt>(`/orders/${id}/receipt`);
  return data;
};

// updateOrderStatus = actualizarEstatusDeOrden: cambia el estatus de la orden (PATCH /orders/:id/status).
// collectBalance (opcional) = cobrar el saldo en efectivo al entregar.

export const getItemsRanking = async (
  from: string,
  to: string,
  limit = 10,
  onlyCustom = false,
): Promise<RankingItem[]> => {
  const { data } = await apiClient.get<RawRankingItem[] | Page<RawRankingItem>>(
    "/orders/ranking/items",
    {
      params: { from, to, limit, onlyCustom: onlyCustom ? true : undefined },
    },
  );
  const raw = Array.isArray(data)
    ? data
    : unwrapPage<RawRankingItem>(data).data;
  return raw.map(mapRankingItem);
};

interface RawRankingItem {
  key: string;
  productId: string | null;
  name: string;
  totalQuantity: number;
  totalSubtotalCents: number;
  orderCount: number;
}

const mapRankingItem = (raw: RawRankingItem): RankingItem => ({
  name: raw.name,
  quantity: raw.totalQuantity,
  ordersCount: raw.orderCount,
  subtotalCents: raw.totalSubtotalCents,
});

// updateOrderStatus = cambiarEstatusDelPedido: mueve el pedido en el
// flujo (PATCH /orders/:id/status) y devuelve el pedido actualizado.
export const updateOrderStatus = async ({
  id,
  status,
  collectBalance,
  collectMethod,
  collectBankAccountId,
  transferReference,
}: UpdateOrderStatusInput): Promise<Order> => {
  const { data } = await apiClient.patch<Order>(`/orders/${id}/status`, {
    status,
    // Solo se mandan cuando vienen: el backend los trata como
    // opcionales y así el cuerpo queda limpio en un cambio normal.
    ...(collectBalance !== undefined ? { collectBalance } : {}),
    ...(collectMethod !== undefined ? { collectMethod } : {}),
    ...(collectBankAccountId !== undefined ? { collectBankAccountId } : {}),
    ...(transferReference !== undefined ? { transferReference } : {}),
  });
  return data;
};
