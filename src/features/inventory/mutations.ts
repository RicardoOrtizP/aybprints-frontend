// Mutations del módulo Catálogo (react-query real sobre api.ts).
// Cada cambio invalida la lista (y el detalle cuando aplica) para que
// la página se actualice sola, sin recargar.
// (En el proyecto real, además muestra el toast de éxito/error con
// showApiSuccess/showApiError.)
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createProduct, toggleProductActive, updateProduct } from "./api";
import { catalogKeys } from "./keys";
import type { CreateProductPayload, UpdateProductPayload } from "./types";

// useCreateProduct = crear un artículo del catálogo.
export const useCreateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProductPayload) => createProduct(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: catalogKeys.lists() });
    },
  });
};

// useUpdateProduct = actualizar un artículo (árbol completo).
export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateProductPayload;
    }) => updateProduct(id, payload),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: catalogKeys.lists() });
      queryClient.invalidateQueries({ queryKey: catalogKeys.detail(id) });
    },
  });
};

// useToggleProductActive = pausar o reactivar un artículo desde la
// lista (acción rápida: solo cambia isActive, sin abrir el formulario).
export const useToggleProductActive = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      toggleProductActive(id, isActive),
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: catalogKeys.lists() });
      queryClient.invalidateQueries({ queryKey: catalogKeys.detail(id) });
    },
  });
};
