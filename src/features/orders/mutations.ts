import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Order, OrderStatus, UpdateOrderInput } from "./types";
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
    mutationFn: createOrder,
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: orderKeys.customers() });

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
    mutationFn: ({
      id,
      status,
      collectBalance,
    }: {
      id: string;
      status: OrderStatus;
      collectBalance?: boolean;
    }) => updateOrderStatus(id, status, collectBalance),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: orderKeys.lists() });
      await queryClient.cancelQueries({
        queryKey: [...orderKeys.all, "history"],
      });
      const previousLists = queryClient.getQueriesData<Page<Order>>({
        queryKey: orderKeys.lists(),
      });
      const previousDetail = queryClient.getQueryData<Order>(
        orderKeys.detail(id),
      );
      patchOrderInPages(queryClient, id, { status });
      return { previousLists, previousDetail };
    },
    onError: (err, { id }, context) => {
      context?.previousLists?.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      if (context?.previousDetail) {
        queryClient.setQueryData(orderKeys.detail(id), context.previousDetail);
      }
      showApiError(err, "No se pudo cambiar el estatus");
    },
    // Confirmación al cambiar el estatus: antes el cambio era silencioso
    // (el Kanban se movía pero nada lo confirmaba). Quien entrega no recibe
    // el toast del socket, así que este es su aviso.
    onSuccess: (order, { status }) => {
      showApiSuccess(
        status === "ENTREGADO" ? "Pedido entregado" : "Estatus actualizado",
        `Folio ${order.folio}`,
      );
    },
    onSettled: (_data, _err, { id, status, collectBalance }) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(id) });
      if (status === "ENTREGADO" && collectBalance) {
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
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(order.id), order);
      queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: [...orderKeys.all, "history"],
      });
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(order.id) });
      showApiSuccess("Pedido actualizado", `Folio ${order.folio}`);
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
