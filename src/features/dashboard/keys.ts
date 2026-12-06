import type { DashboardFilters } from "./types";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  stats: (filters: DashboardFilters) =>
    [...dashboardKeys.all, "stats", filters] as const,
};
