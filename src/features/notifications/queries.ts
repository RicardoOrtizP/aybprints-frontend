// useStockNotifications = usarNotificacionesDeStock: faltantes sin ver
// para la campana. Se refresca solo cuando algo la invalida: el socket
// `notification:created`, crear/editar un pedido con faltantes, o

import { useQuery } from "@tanstack/react-query";
import type { StockNotification } from "./types";
import { notificationKeys } from "./keys";
import { getNotifications } from "./api";

// marcar una/todas como vistas (ver mutations.ts).
export const useStockNotifications = () => {
  return useQuery<StockNotification[]>({
    queryKey: notificationKeys.stock(),
    queryFn: () => getNotifications(),
  });
};
