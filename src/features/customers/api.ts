import { apiClient } from "../../lib/apli-client";
import { unwrapPage, type Page } from "../../lib/format";
import type { CustomerFilters, PublicCustomer } from "./customer.types";

export const getCustomers = async (
  filters: CustomerFilters = {},
): Promise<Page<PublicCustomer>> => {
  const { data } = await apiClient.get<Page<PublicCustomer> | PublicCustomer[]>(
    "/customers",
    {
      params: filters,
    },
  );
  return unwrapPage<PublicCustomer>(data);
};

export const getCustomerById = async (id: string): Promise<PublicCustomer> => {
  const { data } = await apiClient.get<PublicCustomer>(`/customers/${id}`);
  return data;
};
