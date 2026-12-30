import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DeliveryNotification, OrderDeliveredPayload } from "./types";

/** Máximo de notificaciones guardadas: solo las 20 más recientes. */
const MAX_NOTIFICATIONS = 20;

interface NotificationsState {
  notifications: DeliveryNotification[];
  // addNotification = agregarNotificacion: la pone primero; si ya existe
  // (mismo pedido y misma entrega) no la duplica.
  addNotification: (payload: OrderDeliveredPayload) => void;
  // markAsRead = marcarComoLeida: marca todas las del pedido como leídas.
  markAsRead: (orderId: string) => void;
  // markAllAsRead = marcarTodasComoLeidas.
  markAllAsRead: () => void;
}

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set) => ({
      notifications: [],
      addNotification: (payload) =>
        set((state) => {
          // Evita duplicados: mismo pedido entregado a la misma hora.
          if (
            state.notifications.some(
              (n) =>
                n.orderId === payload.orderId &&
                n.deliveredAt === payload.deliveredAt,
            )
          ) {
            return state;
          }
          const notifications = [
            { ...payload, read: false },
            ...state.notifications,
          ].slice(0, MAX_NOTIFICATIONS);
          return { notifications };
        }),
      markAsRead: (orderId) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.orderId === orderId ? { ...n, read: true } : n,
          ),
        })),
      markAllAsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) => ({ ...n, read: true })),
        })),
    }),
    {
      name: "imprenta-notifications",
      // Solo se persiste la lista: las acciones no se guardan.
      partialize: (state) => ({ notifications: state.notifications }),
    },
  ),
);

/**
 * useUnreadNotificationsCount = contador de entregas no leídas: deriva el
 * número desde la lista. La campana lo SUMA con los faltantes sin ver
 * para el badge total (ver NotificationBell).
 */
export const useUnreadNotificationsCount = () =>
  useNotificationsStore((s) => s.notifications.filter((n) => !n.read).length);
