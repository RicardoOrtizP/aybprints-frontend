import { apiClient } from "../../../lib/apli-client";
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
