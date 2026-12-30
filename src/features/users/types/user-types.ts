export type AdminRole = "ADMIN" | "MANAGER" | "USER" | "DEV" | "VIEWER";
export const ADMIN_ROLES: readonly AdminRole[] = [
  "ADMIN",
  "MANAGER",
  "USER",
] as const;

export const ROLE_LABELS: Record<AdminRole, string> = {
  ADMIN: "Administrador",
  MANAGER: "Manager",
  USER: "Usuario",
  DEV: "Desarrollador",
  VIEWER: "Visitante",
};

// AdminUser- usuario tal como lo devuelve el api/users
export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
  emailVerifiedAt: string;
}

export interface UsersFilters {
  search?: string;
  role?: AdminRole;
  sortBy?: "name" | "email" | "createdAt";
  sortOrder?: "ASC" | "DESC";
  page?: number;
  limit?: number;
}

export interface UpdateRoleInput {
  id: string;
  role: AdminRole;
}

export interface UpdateActiveInput {
  id: string;
  isActive: boolean;
}
