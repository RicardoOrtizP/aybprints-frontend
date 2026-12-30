import { apiClient } from "../../../lib/api-client";
import { unwrapPage, type Page } from "../../../lib/format";
import type {
  AdminUser,
  UpdateActiveInput,
  UpdateRoleInput,
  UsersFilters,
} from "../types/user-types";

//getUsers - obtenerUsuario, lista paginada con filtros
export const getUsers = async (
  filters: UsersFilters = {},
): Promise<Page<AdminUser>> => {
  const { data } = await apiClient.get<Page<AdminUser> | AdminUser[]>(
    "/users",
    {
      params: filters,
    },
  );
  return unwrapPage<AdminUser>(data);
};

// getUserById
export const getUserById = async (id: string): Promise<AdminUser> => {
  const { data } = await apiClient.get<AdminUser>(`/users/${id}`);
  return data;
};

// updateUserRole = actualizarRol: cambia el rol (solo ADMIN).
// El usuario afectado conserva su sesión: su token expira en 15 min.
export const updateUserRole = async ({
  id,
  role,
}: UpdateRoleInput): Promise<AdminUser> => {
  const { data } = await apiClient.patch<AdminUser>(`/users/${id}/role`, {
    role,
  });
  return data;
};

// updateUserActive = actualizarActivo: activa o desactiva (solo ADMIN).
// Un admin no puede desactivarse a sí mismo: el backend responde 400.
export const updateUserActive = async ({
  id,
  isActive,
}: UpdateActiveInput): Promise<AdminUser> => {
  const { data } = await apiClient.patch<AdminUser>(`/users/${id}/active`, {
    isActive,
  });
  return data;
};

export interface VerifiedUserResult {
  id: string;
  name?: string;
  email?: string;
  emailVerifiedAt?: string | null;
}

// ChangeUserPasswordResult = resultado de cambiar la contraseña
// (respuesta de PATCH .../password). La UI no depende de ningún campo:
// el éxito lo dice el 2xx y el texto del diálogo lo arma el front.
// `message` se tipa opcional por si el backend manda uno.
export interface ChangeUserPasswordResult {
  message?: string;
}

// verifyUserEmail = verificarCorreoDelUsuario: marca el correo del
// usuario como verificado sin que él abra el enlace (solo ADMIN).
// Sirve cuando el correo de verificación nunca llegó.
export const verifyUserEmail = async (
  userId: string,
): Promise<VerifiedUserResult> => {
  const { data } = await apiClient.post<VerifiedUserResult>(
    `/auth/admin/users/${userId}/verify-email`,
  );
  return data;
};

// changeUserPassword = cambiarContrasenaDelUsuario: el ADMIN pone una
// contraseña nueva a otro usuario (solo ADMIN). No se manda la
// contraseña anterior (el ADMIN no la sabe) y no hay cambio
// obligatorio: el usuario entra con esta y la cambia cuando quiera
// desde su perfil.
export const changeUserPassword = async (
  userId: string,
  newPassword: string,
): Promise<ChangeUserPasswordResult> => {
  const { data } = await apiClient.patch<ChangeUserPasswordResult>(
    `/auth/admin/users/${userId}/password`,
    { newPassword },
  );
  return data;
};
