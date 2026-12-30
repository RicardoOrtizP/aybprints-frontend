// Claves de TanStack Query del módulo Notificaciones.
export const notificationKeys = {
  all: ["notifications"] as const,
  // stock = faltantes de stock sin ver (GET /notifications).
  stock: () => [...notificationKeys.all, "stock"] as const,
};
