// Claves de TanStack Query del módulo Catálogo.
export const catalogKeys = {
  all: ["catalog"] as const,
  lists: () => [...catalogKeys.all, "list"] as const,
  list: (filters: {
    search?: string;
    isActive?: boolean;
    lowStock?: boolean;
    page?: number;
    limit?: number;
  }) => [...catalogKeys.lists(), filters] as const,
  detail: (id: string) => [...catalogKeys.all, "detail", id] as const,
};
