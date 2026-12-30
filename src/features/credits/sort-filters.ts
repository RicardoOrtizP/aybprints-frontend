// CreditsSortState = estadoDeOrdenYFechas: lo que guarda CreditsPage.
// sortOrderTouched = ¿el usuario ya tocó el botón ↑/↓? Solo sirve
// para decidir el default al cambiar de campo; NUNCA se manda al

import type { CreditSortBy, CreditSortOrder } from "./types";

// backend (la API solo lee sortBy/sortOrder/from/to).
export interface CreditsSortState {
  sortBy: CreditSortBy;
  sortOrder: CreditSortOrder;
  // from = desde / to = hasta: 'YYYY-MM-DD' o '' (sin filtro).
  from: string;
  to: string;
  sortOrderTouched: boolean;
}

// DEFAULT_CREDITS_SORT = ordenPorDefecto: fecha de creación, más
// nuevos primero, sin rango de fechas.
export const DEFAULT_CREDITS_SORT: CreditsSortState = {
  sortBy: "createdAt",
  sortOrder: "DESC",
  from: "",
  to: "",
  sortOrderTouched: false,
};

// defaultSortOrderFor = direccionPorDefectoDe: DESC para fecha (lo
// nuevo primero), ASC para cliente (A→Z).
const defaultSortOrderFor = (sortBy: CreditSortBy): CreditSortOrder =>
  sortBy === "customerName" ? "ASC" : "DESC";

// applySortBy = aplicarCampoDeOrden: cambia el campo del Select. Si
// la dirección nunca se tocó, aplica el default del campo nuevo
// (Cliente → ↑ Asc); si ya se tocó, conserva la dirección elegida.
export const applySortBy = (
  state: CreditsSortState,
  sortBy: CreditSortBy,
): CreditsSortState => ({
  ...state,
  sortBy,
  sortOrder: state.sortOrderTouched
    ? state.sortOrder
    : defaultSortOrderFor(sortBy),
});

// toggleSortOrder = alternarDireccion: el botón ↑ Asc / ↓ Desc.
// Marca sortOrderTouched: desde aquí la dirección es del usuario y
// cambiar de campo ya no la mueve sola.
export const toggleSortOrder = (state: CreditsSortState): CreditsSortState => ({
  ...state,
  sortOrder: state.sortOrder === "ASC" ? "DESC" : "ASC",
  sortOrderTouched: true,
});

// applyFrom = aplicarDesde: pone la fecha "Desde" ('' = sin filtro).
// Si queda después de "Hasta", mueve "Hasta" a ese mismo día para
// que el rango nunca quede invertido.
export const applyFrom = (
  state: CreditsSortState,
  from: string,
): CreditsSortState => ({
  ...state,
  from,
  to: from && state.to && from > state.to ? from : state.to,
});

// applyTo = aplicarHasta: pone la fecha "Hasta" ('' = sin filtro).
// Si queda antes de "Desde", mueve "Desde" a ese mismo día.
export const applyTo = (
  state: CreditsSortState,
  to: string,
): CreditsSortState => ({
  ...state,
  to,
  from: to && state.from && to < state.from ? to : state.from,
});

// clearDates = limpiarFechas: quita el rango completo; el
// ordenamiento (campo, dirección y si se tocó) se queda como está.
export const clearDates = (state: CreditsSortState): CreditsSortState => ({
  ...state,
  from: "",
  to: "",
});

// hasDates = ¿hayFechas?: true si alguno de los dos lados tiene
// fecha; solo entonces se muestra el botón "Limpiar fechas".
export const hasDates = (state: CreditsSortState): boolean =>
  state.from !== "" || state.to !== "";
