// useMarkNotificationAsRead = usarMarcarComoVista: marca UNA

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationKeys } from "./keys";
import { markAllNotificationsAsRead, markNotificationAsRead } from "./api";

// notificación de faltante como vista (desaparece para todos).
export const useMarkNotificationAsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markNotificationAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.stock() });
    },
  });
};

// useMarkAllNotificationsAsRead = usarMarcarTodasComoVistas: marca
// todos los faltantes sin ver. Las entregas se marcan aparte, en el
// store (ver NotificationBell).
export const useMarkAllNotificationsAsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.stock() });
    },
  });
};
