// getNotifications = listarNotificaciones: solo las NO leídas, más

import { apiClient } from "../../lib/api-client";
import type { StockNotification } from "./types";

// recientes primero (el backend pone el tope de 50).
export const getNotifications = async (): Promise<StockNotification[]> => {
  const { data } = await apiClient.get<StockNotification[]>("/notifications");
  return data;
};

// markNotificationAsRead = marcarNotificacionComoVista: la quita del
// listado para todos (queda leída en el backend). 404 si no existe.
export const markNotificationAsRead = async (
  id: string,
): Promise<StockNotification> => {
  const { data } = await apiClient.patch<StockNotification>(
    `/notifications/${id}/read`,
  );
  return data;
};

// markAllNotificationsAsRead = marcarTodasComoVistas: marca todas las
// no leídas y devuelve cuántas se actualizaron.
export const markAllNotificationsAsRead = async (): Promise<{
  updatedCount: number;
}> => {
  const { data } = await apiClient.patch<{ updatedCount: number }>(
    "/notifications/read-all",
  );
  return data;
};
