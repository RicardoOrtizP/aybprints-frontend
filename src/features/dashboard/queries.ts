// useDashboardStats = usarEstadisticas: KPIs + ingresos por dia +

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { dashboardKeys } from "./keys";
import type { DashboardFilters } from "./types";
import { getDashboardStats } from "./api";

// pedidos por estatus del rango elegido.
export const useDashboardStats = (filters: DashboardFilters = {}) => {
  return useQuery({
    queryKey: dashboardKeys.stats(filters),
    queryFn: () => getDashboardStats(filters),
    enabled: filters.from! <= filters.to!,
    placeholderData: keepPreviousData,
  });
};
