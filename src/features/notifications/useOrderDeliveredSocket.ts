import { useEffect } from "react";
import { showApiSuccess, showApiWarning } from "../../lib/api-error";
import { formatMoney } from "../../lib/format";
import { getAccessToken } from "../../lib/token-store";
import { orderKeys } from "../orders/keys";
import { notificationKeys } from "./keys";
import { connectOrderSocket, disconnectOrderSocket } from "./socket";
import { useNotificationsStore } from "./store";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthUser } from "../auth/store/auth-store";

export const useOrderDeliveredSocket = (): void => {
  const user = useAuthUser();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Sin usuario no hay sesión: sin socket (nunca en la pantalla de login,
    // porque este hook solo vive dentro del AppLayout autenticado).
    if (!user) {
      disconnectOrderSocket();
      return;
    }
    const token = getAccessToken();
    if (!token) return;

    connectOrderSocket(
      token,
      (payload) => {
        // 1. Guardar en el store (últimas 20, persistidas en localStorage).
        useNotificationsStore.getState().addNotification(payload);
        // 2. Toast de éxito (el proveedor de toasts vive en main.tsx).
        showApiSuccess(
          `Pedido ${payload.folio} entregado`,
          `${payload.customerName} • ${formatMoney(payload.totalCents)}`,
        );
        // 3. Refrescar órdenes: listas, Kanban, historial y el detalle.
        queryClient.invalidateQueries({ queryKey: orderKeys.lists() });
        queryClient.invalidateQueries({
          queryKey: [...orderKeys.all, "history"],
        });
        queryClient.invalidateQueries({
          queryKey: orderKeys.detail(payload.orderId),
        });
      },
      (payload) => {
        // Faltantes de stock: un toast de advertencia por faltante con
        // el mensaje que armó el backend («Faltan N X para el pedido…»).
        for (const notification of payload.notifications) {
          showApiWarning("Falta stock", notification.message);
        }
        // Refrescar la campana: la query trae los faltantes sin ver.
        queryClient.invalidateQueries({ queryKey: notificationKeys.stock() });
      },
    );

    // Al desmontar o cambiar la sesión: cerrar la conexión.
    return () => {
      disconnectOrderSocket();
    };
  }, [user, queryClient]);
};
