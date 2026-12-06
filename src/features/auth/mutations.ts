import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "./store/auth-store";
import {
  login,
  logout,
  register,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  verifyEmail,
} from "./api/auth-api";
import { showApiError } from "../../lib/api-error";
import { clearAccessToken, setAccessToken } from "../../lib/token-store";
import { authKeys } from "./auth-keys";

const useSetSession = () => {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);

  return (data: {
    user: Parameters<typeof setUser>[0];
    accessToken: string;
  }) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    queryClient.setQueryData(authKeys.me(), data.user);
  };
};

export const useLogin = () => {
  const setSession = useSetSession();
  return useMutation({
    mutationFn: login,
    onSuccess: setSession,
    onError: (error) => showApiError(error, "No se pudo iniciar sesión."),
  });
};

export const useRegister = () => {
  // const setSession = useSetSession();
  return useMutation({
    mutationFn: register,
    // onSuccess: setSession,
    onError: (error) => showApiError(error, "No se pudo crear la cuenta"),
  });
};

// useVerifyEmail = verificar el correo con el token del enlace.
// Sin toast: la VerifyEmailPage muestra sus propios estados (éxito con
// el botón "Ir a iniciar sesión", error con el mensaje del backend y
// el formulario para pedir otro enlace).
export const useVerifyEmail = () => {
  return useMutation({
    mutationFn: verifyEmail,
  });
};

// useResendVerification = pedir otro enlace de verificación.
// Tampoco lleva toast: la página muestra "Enlace reenviado" cuando
// resuelve (el backend responde igual exista o no el correo).
export const useResendVerification = () => {
  return useMutation({
    mutationFn: resendVerification,
  });
};

// useRequestPasswordReset = pedir el enlace de recuperación.
export const useRequestPasswordReset = () => {
  return useMutation({
    mutationFn: requestPasswordReset,
  });
};

// useResetPassword = crear la contraseña nueva con el token del enlace.
export const useResetPassword = () => {
  return useMutation({
    mutationFn: (input: { token: string; password: string }) =>
      resetPassword(input.token, input.password),
  });
};

// useLogout = cerrar sesión: revoca el refresh en el backend y, pase
// lo que pase (onSettled corre también si el POST falla), limpia el
// token en memoria, el usuario del store y la caché de react-query.
// La navegación a /login la hace el componente que llama a mutate.
export const useLogout = () => {
  const queryClient = useQueryClient();
  const clearUser = useAuthStore((s) => s.clearUser);

  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      clearAccessToken();
      clearUser();
      queryClient.removeQueries({ queryKey: authKeys.me() });
      queryClient.clear();
    },
  });
};
