import { useMutation, useQueryClient } from "@tanstack/react-query";
import { registerCreditPayment } from "./api";
import { showApiError, showApiSuccess } from "../../lib/api-error";
import { creditKeys } from "./keys";
import type { CreditPaymentInput } from "./types";
import { cashKeys } from "../cash/keys";

// useRegisterCreditPayment = usarRegistrarAbono: registra el abono e invalida lista, detalle y plan semanal.
export const useRegisterCreditPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CreditPaymentInput }) =>
      registerCreditPayment(id, input),
    onSuccess: (_data, { id, input }) => {
      queryClient.invalidateQueries({ queryKey: creditKeys.lists() });
      queryClient.invalidateQueries({ queryKey: creditKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: creditKeys.installments(id) });

      // queryClient.invalidateQueries({ queryKey: dashboardKeys.all});

      if (input.method === "EFECTIVO") {
        queryClient.invalidateQueries({ queryKey: cashKeys.all });
      }
      showApiSuccess("Abono registrado");
    },
    onError: (error) => showApiError(error, "No se pudo registrar el abono"),
  });
};
