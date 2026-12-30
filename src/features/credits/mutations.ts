import { useMutation, useQueryClient } from "@tanstack/react-query";
import { registerCreditPayment } from "./api";
import { showApiError, showApiSuccess } from "../../lib/api-error";
import { creditKeys } from "./keys";
import type { CreditPaymentInput } from "./types";
import { cashKeys } from "../cash/keys";
import { dashboardKeys } from "../dashboard/keys";

// useRegisterCreditPayment = usarRegistrarAbono: registra el abono (cualquier
// monto hasta saldar; ya no hay parcialidades) e invalida lista, detalle,
// historial de abonos y el corte de sábado, porque el saldo del cliente y
// los KPIs del corte cambian con el abono.
// (En el proyecto real, además muestra el toast de éxito/error con showApiSuccess/showApiError.)
export const useRegisterCreditPayment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CreditPaymentInput }) =>
      registerCreditPayment(id, input),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: creditKeys.lists() });
      queryClient.invalidateQueries({ queryKey: creditKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: creditKeys.corte() });
      // El dashboard muestra el crédito pendiente y lo esperado en caja:
      // cambia con cualquier abono, sea cual sea el método.
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      // Todo abono se registra en caja (el backend lo hace solo): el
      // efectivo como ingreso a la gaveta y la transferencia/depósito
      // con método + cuenta destino, sin inflar el efectivo esperado.
      // Sin esta invalidación, la página de Caja sigue mostrando los
      // movimientos viejos hasta que vence el staleTime (60 s en el
      // queryClient) o se recarga la página.
      queryClient.invalidateQueries({ queryKey: cashKeys.all });
    },
  });
};
