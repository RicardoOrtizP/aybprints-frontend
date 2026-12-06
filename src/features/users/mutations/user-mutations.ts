import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Page } from "../../../lib/format";
import { userKeys } from "../store/keys";
import type {
  AdminUser,
  UpdateActiveInput,
  UpdateRoleInput,
} from "../types/user-types";
import { showApiError, showApiSuccess } from "../../../lib/api-error";
import { updateUserActive, updateUserRole } from "../api/users-api";

// applyToLists = aplicarAListas: transforma todas las listas de usuarios
// en caché (cada filtro/página es una entrada distinta) con la misma
// función. Es lo que hace que el cambio se vea al instante en la tabla.
const applyToLists = (
  queryClient: ReturnType<typeof useQueryClient>,
  apply: (user: AdminUser) => AdminUser,
  matchId: string,
) => {
  queryClient.setQueriesData<Page<AdminUser>>(
    { queryKey: userKeys.lists() },
    (old) =>
      old
        ? {
            ...old,
            data: old.data.map((u) => (u.id === matchId ? apply(u) : u)),
          }
        : old,
  );
};

// useUpdateUserRole = usarActualizarRol: cambia el rol de un usuario.
export const useUpdateUserRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUserRole,
    onMutate: async (input: UpdateRoleInput) => {
      // 1. Cancela refetchs y guarda todas las listas para el rollback.
      await queryClient.cancelQueries({ queryKey: userKeys.lists() });
      const previous = queryClient.getQueriesData<Page<AdminUser>>({
        queryKey: userKeys.lists(),
      });
      // 2. Pinta el rol nuevo al instante en la tabla.
      applyToLists(queryClient, (u) => ({ ...u, role: input.role }), input.id);
      return { previous };
    },
    onError: (err, _input, context) => {
      // 3. Si el backend falla, restaura cada lista guardada.
      context?.previous.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      showApiError(err, "No se pudo cambiar el rol");
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(userKeys.detail(updated.id), updated);
      showApiSuccess("Rol actualizado");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
    },
  });
};

// useUpdateUserActive = usarActualizarActivo: activa o desactiva un usuario.
export const useUpdateUserActive = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUserActive,
    onMutate: async (input: UpdateActiveInput) => {
      await queryClient.cancelQueries({ queryKey: userKeys.lists() });
      const previous = queryClient.getQueriesData<Page<AdminUser>>({
        queryKey: userKeys.lists(),
      });
      applyToLists(
        queryClient,
        (u) => ({ ...u, isActive: input.isActive }),
        input.id,
      );
      return { previous };
    },
    onError: (err, _input, context) => {
      context?.previous.forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      showApiError(err, "No se pudo cambiar el estado del usuario");
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(userKeys.detail(updated.id), updated);
      showApiSuccess(
        updated.isActive ? "Usuario activado" : "Usuario desactivado",
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
    },
  });
};
