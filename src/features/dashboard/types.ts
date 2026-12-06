// DashboardRevenueDay = ingresos de un dia: fecha, pedidos creados ese

import type { OrderStatus } from "../orders/types";

// dia (sin cancelados) y lo que suman.
export interface DashboardRevenueDay {
  date: string; // YYYY-MM-DD
  ordersCount: number;
  revenueCents: number;
  collectedCents: number;
}

// DashboardStatusCount = cuantos pedidos hay HOY en cada estatus.
export interface DashboardStatusCount {
  status: OrderStatus;
  count: number;
}

// DashboardKpis = los numeros grandes del dashboard.
export interface DashboardKpis {
  ordersCount: number;
  revenueCents: number;
  deliveredCount: number;
  pendingCount: number;
  collectedCents: number;
  cancelledCount: number;
  averageTicketCents: number;
  newCustomersCount: number;
  pendingCreditCents: number;
  overdueCreditsCount: number;
  cashExpectedCents: number | null;
}

export interface DashboardStats {
  period: { from: string; to: string };
  kpis: DashboardKpis;
  revenueByDay: DashboardRevenueDay[];
  ordersByStatus: DashboardStatusCount[];
}

// DashboardFilters = filtros de la pagina: rango de fechas.
export interface DashboardFilters {
  from?: string;
  to?: string;
}
