import { useQuery } from "@tanstack/react-query";
import type { ProductFilters } from "./types";
import { catalogKeys } from "./keys";
import { getProductById, getProducts } from "./api";

// useProducts = listar artículos del catálogo (paginado, con filtros).
export const useProducts = (filters: ProductFilters = {}) => {
  return useQuery({
    queryKey: catalogKeys.list(filters),
    queryFn: () => getProducts(filters),
  });
};

// useProduct = detalle de un artículo (variantes + grupos de opciones).
export const useProduct = (id: string | null) => {
  return useQuery({
    queryKey: catalogKeys.detail(id ?? ""),
    queryFn: () => getProductById(id as string),
    enabled: !!id,
  });
};
