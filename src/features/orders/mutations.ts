import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  CreateOrderInput,
  Order,
  OrderStatus,
  UpdateOrderInput,
  UpdateOrderStatusInput,
} from "./types";
import { type Page } from "../../lib/format";
import { orderKeys } from "./keys";
import { showApiError, showApiSuccess } from "../../lib/api-error";
import {
  createOrder,
  quoteOrderItems,
  updateOrder,
  updateOrderStatus,
} from "./api";
import { cashKeys } from "../cash/keys";
import { notificationKeys } from "../notifications/keys";
import { creditKeys } from "../credits/keys";

const patchOrderInPages = (
  queryClient: ReturnType<typeof useQueryClient>,
  orderId: string,
  patch: Partial<Order>,
) => {
  queryClient.setQueriesData<Page<Order>>(
    { queryKey: orderKeys.lists() },
    (old) =>
      old
        ? {
            ...old,
            data: old.data.map((o) =>
              o.id === orderId ? { ...o, ...patch } : o,
            ),
          }
        : old,
  );
  queryClient.setQueriesData<Page<Order>>(
    { queryKey: [...orderKeys.all, "history"] },
    (old) =>
      old
        ? {
            ...old,
            data: old.data.map((o) =>
              o.id === orderId ? { ...o, ...patch } : o,
            ),
          }
        : old,
  );
  queryClient.setQueryData<Order>(orderKeys.detail(orderId), (old) =>
    old ? { ...old, ...patch } : old,
  );
};

// useCreateOrder = usarCrearOrden: mutacion que crea la orden; al exito invalida la lista y los clientes.
export const useCreateOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrderInput) => createOrder(input),
    onSuccess: (order, input) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: orderKeys.customers() });
      queryClient.invalidateQueries({ queryKey: creditKeys.all });
      // Si faltó stock, el backend creó notificaciones persistentes:
      // refrescar la campana (el socket también avisa, pero así no
      // depende de que la conexión esté viva).
      if (order.stockShortages?.length) {
        queryClient.invalidateQueries({ queryKey: notificationKeys.stock() });
      }
      // El anticipo en EFECTIVO entra a caja como INGRESO (el backend lo
      // registra solo): sin esto, la página de Caja no muestra el
      // anticipo hasta que vence el staleTime (60 s) o se recarga.
      if (order.paymentType === "EFECTIVO" && order.depositCents > 0) {
        queryClient.invalidateQueries({ queryKey: cashKeys.all });
      }
      showApiSuccess("Orden creada", `Folio ${order.folio}`);
    },
    onError: (error) => showApiError(error, "No se pudo crear la orden"),
  });
};

// Cambio de estatus con optimistic update: la tarjeta se mueve al instante
// en el Kanban; si el backend falla, vuelve a su columna (rollback).
export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateOrderStatusInput) => updateOrderStatus(input),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: orderKeys.lists() });
      const previousLists = queryClient.getQueriesData<Page<Order>>({
        queryKey: orderKeys.lists(),
      });
      queryClient.setQueriesData<Page<Order>>(
        { queryKey: orderKeys.lists() },
        (page) =>
          page
            ? {
                ...page,
                data: page.data.map((order) =>
                  order.id === id ? { ...order, status } : order,
                ),
              }
            : page,
      );
      return { previousLists };
    },
    onError: (_error, _input, context) => {
      context?.previousLists.forEach(([queryKey, page]) => {
        queryClient.setQueryData(queryKey, page);
      });
    },
    onSuccess: (_order, input) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      if (input.status === "ENTREGADO" && input.collectBalance) {
        queryClient.invalidateQueries({ queryKey: cashKeys.all });
      }
    },
  });
};

// useUpdateOrder = usarActualizarPedido: mutación que edita la orden
// (artículos, descuento, notas, fecha de entrega); al éxito actualiza el
// detalle en caché, invalida listas/Kanban/historial y muestra toast.
export const useUpdateOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateOrderInput }) =>
      updateOrder(id, input),
    onSuccess: (order, { id, input }) => {
      // Igual que al crear: faltantes nuevos - campana al día
      if (order.stockShortages?.length) {
        queryClient.invalidateQueries({ queryKey: notificationKeys.stock() });
      }
      //queryClient.setQueryData(orderKeys.detail(order.id), order);
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: [...orderKeys.all, "history"],
      });
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(order.id) });
      // showApiSuccess("Pedido actualizado", `Folio ${order.folio}`);
    },
    onError: (error) => showApiError(error, "No se pudo actualizar el pedido"),
  });
};

// useQuoteOrderItems = usarCotizarArticulos: guarda la cotizacion y actualiza el detalle en cache.
export const useQuoteOrderItems = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      items,
    }: {
      id: string;
      items: { orderItemId: string; unitPriceCents: number }[];
    }) => quoteOrderItems(id, items),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      showApiSuccess("Cotización guardada");
    },
    onError: (error) => showApiError(error, "No se pudo guardar la cotización"),
  });
};
