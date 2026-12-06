// getDashboardStats = obtenerEstadisticas: KPIs + ingresos por dia +

import { apiClient } from "../../lib/apli-client";
import type { DashboardFilters, DashboardStats } from "./types";

// pedidos por estatus (GET /api/dashboard/stats).
export const getDashboardStats = async (
  filters: DashboardFilters = {},
): Promise<DashboardStats> => {
  const { data } = await apiClient.get<DashboardStats>("/dashboard/stats", {
    params: {
      from: filters.from || undefined,
      to: filters.to || undefined,
    },
  });
  return data;
};
