import { useQuery } from "@tanstack/react-query";
import { customerKeys } from "./keys";
import type { CustomerFilters } from "./customer.types";
import { getCustomerById, getCustomers } from "./api";

export const useCustomers = (filters: CustomerFilters = {}) => {
  return useQuery({
    queryKey: customerKeys.list(filters),
    queryFn: () => getCustomers(filters),
  });
};

export const useCustomerById = (id: string) => {
  return useQuery({
    queryKey: customerKeys.detail(id),
    queryFn: () => getCustomerById(id),
    enabled: !!id,
  });
};
