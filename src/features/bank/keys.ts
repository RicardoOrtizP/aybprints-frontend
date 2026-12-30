// Claves de TanStack Query del módulo Cuentas Bancarias.
export const bankAccountKeys = {
  all: ["bank-accounts"] as const,
  lists: () => [...bankAccountKeys.all, "list"] as const,
  list: (filters: { isActive?: boolean }) =>
    [...bankAccountKeys.lists(), filters] as const,
};
