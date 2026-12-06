import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  DeliveryNotification,
  OrderDeliveredPayload,
} from "../types/notification-types";

const MAX_NOTIFICATIONS = 20;

interface NotificationState {
  notifications: DeliveryNotification[];
  addNotification: (payload: OrderDeliveredPayload) => void;
  markAsRead: (orderId: string) => void;
  markAllAsRead: () => void;
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set) => ({
      notifications: [],
      addNotification: (payload) =>
        set((state) => {
          // Evita duplicados, mismo pedido entregado a la misma hora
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
      // solo persiste la lista, las acciones no se guardam
      partialize: (state) => ({ notifications: state.notifications }),
    },
  ),
);

export const useUnreadNotificationsCount = () =>
  useNotificationStore((s) => s.notifications.filter((n) => !n.read).length);
