import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateBankAccountInput, UpdateBankAccountInput } from "./types";
import { createBankAccount, updateBankAccount } from "./api";
import { bankAccountKeys } from "./keys";

// useCreateBankAccount = usarCrearCuentaBancaria: alta de una cuenta.
export const useCreateBankAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBankAccountInput) => createBankAccount(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bankAccountKeys.lists() });
    },
  });
};

// useUpdateBankAccount = usarActualizarCuentaBancaria: edición parcial.
// Activar/desactivar desde la lista es esta misma mutación con
// { isActive } (no hay una mutación aparte de toggle).
export const useUpdateBankAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateBankAccountInput;
    }) => updateBankAccount(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bankAccountKeys.lists() });
    },
  });
};
