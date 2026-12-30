// ---------------------------------------------------------------------------
// API del catálogo (GET /inventory/products, GET /inventory/products/:id,
// POST /inventory/products, PATCH /inventory/products/:id).
//
// La API habla en centavos y el formulario en pesos:
// - Al mandar: pesos -> centavos (pesosToCents, redondeo a centavo).
// - Al precargar para editar: centavos -> pesos (centsToPesos).
// Las dos conversiones viven aquí, en un solo lugar, para que ningún
// componente tenga que acordarse de multiplicar o dividir por 100.
//
// El árbol de variantes y grupos de opciones se manda completo al crear
// y al editar: el backend reemplaza el árbol entero en una transacción
// (así no hay que distinguir qué variante o grupo cambió).
// ---------------------------------------------------------------------------

import { apiClient } from "../../lib/api-client";
import {
  centsToPesos,
  pesosToCents,
  unwrapPage,
  type Page,
} from "../../lib/format.js";
import type {
  CreateProductPayload,
  Product,
  ProductFilters,
  ProductFormValues,
  ProductSummary,
  UpdateProductPayload,
} from "./types.js";

// getProducts = listar artículos (paginado, con filtros). El envelope
// Page<T> es { data, page, limit, total, totalPages }.
export const getProducts = async (
  filters: ProductFilters = {},
): Promise<Page<ProductSummary>> => {
  const { data } = await apiClient.get<Page<ProductSummary>>(
    "/inventory/products",
    {
      params: {
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.isActive !== undefined
          ? { isActive: filters.isActive }
          : {}),
        ...(filters.lowStock !== undefined
          ? { lowStock: filters.lowStock }
          : {}),
        ...(filters.page ? { page: filters.page } : {}),
        ...(filters.limit ? { limit: filters.limit } : {}),
      },
    },
  );
  return unwrapPage(data);
};

// getProductById = detalle de un artículo, con sus variantes y grupos
// de opciones y los contadores (totalStock, lowStockCount, outOfStockCount).
export const getProductById = async (id: string): Promise<Product> => {
  const { data } = await apiClient.get<Product>(`/inventory/products/${id}`);
  return data;
};

// createProduct = crear un artículo del catálogo.
export const createProduct = async (
  payload: CreateProductPayload,
): Promise<Product> => {
  const { data } = await apiClient.post<Product>(
    "/inventory/products",
    payload,
  );
  return data;
};

// updateProduct = actualizar un artículo (árbol completo de variantes y
// grupos: lo que se manda reemplaza lo que había).
export const updateProduct = async (
  id: string,
  payload: UpdateProductPayload,
): Promise<Product> => {
  const { data } = await apiClient.patch<Product>(
    `/inventory/products/${id}`,
    payload,
  );
  return data;
};

// toggleProductActive = pausar o reactivar un artículo (solo isActive,
// sin tocar el resto: es la acción rápida de la lista).
export const toggleProductActive = async (
  id: string,
  isActive: boolean,
): Promise<Product> => {
  const { data } = await apiClient.patch<Product>(`/inventory/products/${id}`, {
    isActive,
  });
  return data;
};

// formValuesToCreatePayload = convertir los valores del formulario
// (pesos) al payload de la API (centavos). Los campos vacíos de texto
// se mandan como undefined (el backend los trata como ausentes).
// Las variantes sin atributos no se mandan (no deberían existir: zod
// ya exige al menos un atributo por variante).
export const formValuesToCreatePayload = (
  values: ProductFormValues,
): CreateProductPayload => ({
  name: values.name.trim(),
  ...(values.description.trim()
    ? { description: values.description.trim() }
    : {}),
  ...(values.sku.trim() ? { sku: values.sku.trim() } : {}),
  priceCents: pesosToCents(values.pricePesos),
  // stock: existencia general (solo la usa el backend cuando el
  // artículo no tiene variantes; con variantes manda la suma).
  stock: values.stock,
  alertThreshold: values.alertThreshold,
  isActive: values.isActive,
  variants: values.variants.map((v) => ({
    attributes: v.attributes,
    stock: v.stock,
  })),
  optionGroups: values.optionGroups.map((g) => ({
    name: g.name.trim(),
    type: g.type,
    required: g.required,
    options: g.options.map((o) => ({
      label: o.label.trim(),
      priceDeltaCents: pesosToCents(o.deltaPesos),
    })),
  })),
});

// formValuesToUpdatePayload = lo mismo que al crear: el formulario de
// edición manda el árbol completo (PATCH con reemplazo total).
export const formValuesToUpdatePayload = (
  values: ProductFormValues,
): UpdateProductPayload => formValuesToCreatePayload(values);

// productToFormValues = convertir un artículo de la API (centavos) a
// los valores del formulario de edición (pesos).
// Los nombres de atributo se derivan de las variantes: la unión de
// las claves de TODAS las variantes, en el orden en que aparecen por
// primera vez (así un artículo de 3 atributos precarga sus 3).
// Los valores elegibles por atributo son los valores distintos que ya
// tienen las variantes (así al editar se pueden regenerar combinaciones
// con los mismos valores). Sin variantes, el artículo es pieza única:
// los atributos quedan vacíos y la existencia es el stock general.
export const productToFormValues = (product: Product): ProductFormValues => {
  const attributeNames: string[] = [];
  for (const variant of product.variants) {
    for (const key of Object.keys(variant.attributes)) {
      if (!attributeNames.includes(key)) attributeNames.push(key);
    }
  }
  const attributeValues: string[][] = attributeNames.map((name) => {
    const seen = new Set<string>();
    const values: string[] = [];
    for (const variant of product.variants) {
      const value = variant.attributes[name];
      if (value !== undefined && !seen.has(value)) {
        seen.add(value);
        values.push(value);
      }
    }
    return values;
  });
  return {
    name: product.name,
    description: product.description ?? "",
    sku: product.sku ?? "",
    pricePesos: centsToPesos(product.priceCents),
    alertThreshold: product.alertThreshold,
    isActive: product.isActive,
    stock: product.totalStock,
    attributeNames,
    attributeValues,
    variants: product.variants.map((v) => ({
      attributes: { ...v.attributes },
      stock: v.stock,
    })),
    optionGroups: product.optionGroups.map((g) => ({
      name: g.name,
      type: g.type,
      required: g.required,
      options: g.options.map((o) => ({
        label: o.label,
        deltaPesos: centsToPesos(o.priceDeltaCents),
      })),
    })),
  };
};
