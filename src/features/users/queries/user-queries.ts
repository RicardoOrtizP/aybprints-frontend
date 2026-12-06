import { useQuery } from "@tanstack/react-query";
import type { UsersFilters } from "../types/user-types";
import { userKeys } from "../store/keys";
import { getUserById, getUsers } from "../api/users-api";

export const useUsers = (filters: UsersFilters = {}) => {
  return useQuery({
    queryKey: userKeys.list(filters),
    queryFn: () => getUsers(filters),
  });
};

export const useUserById = (id: string) => {
  return useQuery({
    queryKey: userKeys.detail(id),
    queryFn: () => getUserById(id),
    enabled: !!id,
  });
};
