import { useMutation, useQueryClient } from "@tanstack/react-query";
import { clearAccessToken } from "../../lib/token-store";
import { authKeys } from "../auth/auth-keys";
import { showApiError, showApiSuccess } from "../../lib/api-error";
import { useAuthStore } from "../auth/store/auth-store";
import { changePassword, logoutAll, updateMyProfile } from "./api";

export const useUpdateMyProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { name: string }) => updateMyProfile(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: authKeys.me() });
      const previous = queryClient.getQueryData(["auth", "me"]);
      queryClient.setQueryData(["auth", "me"], (old: any) =>
        old ? { ...old, name: input.name } : old,
      );
      return { previous };
    },
    onError: (err, _input, context) => {
      if (context?.previous)
        queryClient.setQueryData(["auth", "me"], context.previous);
      showApiError(err, "No se pudo guardar el perfil");
    },
    onSuccess: (updated) => {
      useAuthStore.getState().setUser(updated);
      showApiSuccess("Perfil actualizado");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: authKeys.me() });
    },
  });
};

// useChangePassword = cambiarContrasena: al éxito el backend ya revocó
// TODAS las sesiones (incluida esta), así que se limpia la sesión
// local. La navegación a /login la hace el componente que llama.
// En error NO se limpia nada: la contraseña no cambió y la sesión
// sigue viva (la actual incorrecta es un 403, no un cierre).
export const useChangePassword = () => {
  const queryClient = useQueryClient();
  const clearUser = useAuthStore((s) => s.clearUser);

  return useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) =>
      changePassword(input),
    onSuccess: () => {
      clearAccessToken();
      clearUser();
      queryClient.removeQueries({ queryKey: authKeys.me() });
      queryClient.clear();
      showApiSuccess("Contraseña actualizada", "Inicia sesión de nuevo.");
    },
    onError: (error) => showApiError(error, "No se pudo cambiar la contraseña"),
  });
};

// useLogoutAll = cerrarSesionesEnTodosLados: revoca todos los refresh.
// Como la intención ES salir, la limpieza local va en onSettled:
// aunque el POST falle, la sesión local muere igual que en useLogout.
export const useLogoutAll = () => {
  const queryClient = useQueryClient();
  const clearUser = useAuthStore((s) => s.clearUser);

  return useMutation({
    mutationFn: logoutAll,
    onSettled: () => {
      clearAccessToken();
      clearUser();
      queryClient.removeQueries({ queryKey: authKeys.me() });
      queryClient.clear();
    },
    onError: (error) => showApiError(error, "No se pudo cerrar las sesiones"),
  });
};
