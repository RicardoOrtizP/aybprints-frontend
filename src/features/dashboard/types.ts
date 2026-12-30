// ---------------------------------------------------------------------------
// Tipos del módulo Dashboard (contrato del backend: GET /api/dashboard/stats).
//
// Rediseño 2026-12-20 (campos ADITIVOS del backend, los actuales intactos):
//   - collectedByMethodCents: lo cobrado en el periodo separado por método
//     (efectivo / transferencia / depósito). La suma de los tres es el
//     total de collectedCents.
//   - revenueByDay[].collectedByMethodCents: el mismo desglose por día.
//   - pendingByStatus: pedidos activos HOY por estatus (foto actual, no
//     depende del periodo).
//   - receivableCents: saldo total por cobrar al día de hoy.
//   - refundsByMethodCents (2026-12-21): reembolsos del periodo por
//     método, en POSITIVO. Lo cobrado por método ya viene neto
//     (bruto - reembolsos), así que el bruto se reconstruye sumando:
//     bruto = collectedByMethodCents + refundsByMethodCents.
//
// OJO backend viejo: si el backend todavía no manda los campos nuevos, la
// página NO debe tronar ni mostrar NaN. Por eso estos tipos describen la
// forma YA NORMALIZADA: normalizeDashboardStats (normalize.ts) rellena
// ceros cuando un campo falta, y la query lo aplica con `select`.
// ---------------------------------------------------------------------------

import type { OrderStatus } from "../orders/types";

// CollectedByMethodCents = cobradoPorMétodoEnCentavos: desglose de lo
// cobrado por método de pago. Las claves son las del backend
// (EFECTIVO / TRANSFERENCIA / DEPOSITO), igual que en caja y créditos.
export interface CollectedByMethodCents {
  EFECTIVO: number;
  TRANSFERENCIA: number;
  DEPOSITO: number;
}

// RefundsByMethodCents = reembolsosPorMétodoEnCentavos: cuánto se
// devolvió en el periodo por cada método, siempre en positivo (el
// signo menos lo pone la pantalla). Misma forma y claves que
// CollectedByMethodCents para poder recorrer ambos con la misma
// lista de métodos.
export interface RefundsByMethodCents {
  EFECTIVO: number;
  TRANSFERENCIA: number;
  DEPOSITO: number;
}

// PendingOrderStatus = estatusPendiente: los estatus activos de un pedido
// (sin ENTREGADO ni CANCELADO), las columnas del Kanban.
export type PendingOrderStatus =
  | "PENDIENTE"
  | "EN_DISENO"
  | "CORTE_IMPRESION"
  | "ARMADO"
  | "LISTO_PARA_ENTREGA";

// PendingByStatus = pendientesPorEstatus: cuántos pedidos activos hay HOY
// en cada estatus. La suma es el total de pendientes (pendingCount).
export type PendingByStatus = Record<PendingOrderStatus, number>;

// DashboardRevenueDay = ingresos de un día: fecha, pedidos creados ese
// día (sin cancelados) y lo que suman, más lo que se cobró ese día en
// total y separado por método.
export interface DashboardRevenueDay {
  date: string; // YYYY-MM-DD
  ordersCount: number;
  revenueCents: number;
  collectedCents: number;
  collectedByMethodCents: CollectedByMethodCents;
}

// DashboardStatusCount = cuántos pedidos hay HOY en cada estatus.
export interface DashboardStatusCount {
  status: OrderStatus;
  count: number;
}

// DashboardKpis = los números grandes del dashboard.
export interface DashboardKpis {
  ordersCount: number;
  revenueCents: number;
  collectedCents: number;
  // Desglose de collectedCents por método (nuevo 2026-12-20).
  collectedByMethodCents: CollectedByMethodCents;
  // Reembolsos del periodo por método, en positivo (nuevo 2026-12-21).
  // collectedByMethodCents ya es neto de estos reembolsos.
  refundsByMethodCents: RefundsByMethodCents;
  deliveredCount: number;
  pendingCount: number;
  cancelledCount: number;
  averageTicketCents: number;
  newCustomersCount: number;
  pendingCreditCents: number;
  overdueCreditsCount: number;
  cashExpectedCents: number | null;
  // Saldo total por cobrar hoy (nuevo 2026-12-20).
  receivableCents: number;
}

export interface DashboardStats {
  period: { from: string; to: string };
  kpis: DashboardKpis;
  revenueByDay: DashboardRevenueDay[];
  ordersByStatus: DashboardStatusCount[];
  // Pedidos activos hoy por estatus (nuevo 2026-12-20).
  pendingByStatus: PendingByStatus;
}

// DashboardFilters = filtros de la página: rango de fechas.
export interface DashboardFilters {
  from?: string;
  to?: string;
}
