import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addCashMovement, closeCashSession, openCashSession } from "./api";
import { cashKeys } from "./keys";
import { showApiError, showApiSuccess } from "../../lib/api-error";

export const useOpenCashSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: openCashSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cashKeys.all });
      showApiSuccess("Caja abierta");
    },
    onError: (error) => showApiError(error, "No se pudo abrir la caja"),
  });
};

export const useAddCashMovement = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addCashMovement,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cashKeys.current() });
      showApiSuccess("Movimiento registrado.");
    },
    onError: (error) =>
      showApiError(error, "No se pudo registrar el movimiento"),
  });
};

export const useCloseCashSession = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: closeCashSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cashKeys.all });
      showApiSuccess("Caja cerrada");
    },
    onError: (error) => showApiError(error, "No se pudo cerrar la caja"),
  });
};
