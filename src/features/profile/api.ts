// El perfil se lee de GET /auth/me (la misma query que usa RequireAuth):

import { apiClient } from "../../lib/apli-client";
import { getMe } from "../auth/api/auth-api";
import type { User } from "../auth/types/auth-types";

// no hay un endpoint /profile separado en el backend.
export const getMyProfile = getMe;

// updateMyProfile = actualizar MI nombre: PATCH /auth/me. Solo el
// nombre viaja: el correo y el rol no se editan desde el perfil.
export const updateMyProfile = async (input: {
  name: string;
}): Promise<User> => {
  const { data } = await apiClient.patch<User>("/auth/me", input);
  return data;
};

// changePassword = cambiarContrasena: POST /auth/change-password. El
// backend verifica la actual y, al éxito, revoca TODAS las sesiones.
export const changePassword = async (input: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> => {
  await apiClient.post("/auth/change-password", input);
};

// logoutAll = cerrarSesionesEnTodosLados: POST /auth/logout-all.
export const logoutAll = async (): Promise<void> => {
  await apiClient.post("/auth/logout-all");
};
