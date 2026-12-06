import { useQuery } from "@tanstack/react-query";
import { cashKeys } from "./keys";
import {
  getCashSessionById,
  getCashSessions,
  getCurrentCashSession,
} from "./api";
import { computeCashStats, type CashStats } from "./types";

export const useCurrentCashSession = () => {
  return useQuery({
    queryKey: cashKeys.current(),
    queryFn: getCurrentCashSession,
  });
};

export const useCashSessions = (
  from?: string,
  to?: string,
  closingType?: string,
  page?: number,
  limit?: number,
) => {
  return useQuery({
    queryKey: cashKeys.sessions(from, to, closingType, page, limit),
    queryFn: () => getCashSessions(from, to, closingType, page, limit),
  });
};

// useCashSession = usarSesiónDeCaja: consulta el detalle de una sesión con sus movimientos.
// Solo se dispara cuando hay un id (enabled): el diálogo del historial lo
// abre y lo cierra sin pedir nada cuando está cerrado.
export const useCashSession = (id: string | null) => {
  return useQuery({
    queryKey: cashKeys.session(id ?? ""),
    queryFn: () => getCashSessionById(id as string),
    enabled: !!id,
  });
};
// useCashStats = usarEstadísticasDeCaja: estadísticas del historial en el periodo filtrado.
// Pide hasta 100 sesiones (el máximo que acepta el backend) y agrega en
// el cliente. El mismo hook alimenta el historial y, en el futuro, el
// dashboard: solo cambia el periodo que se le pasa.
export const useCashStats = (
  from?: string,
  to?: string,
  closingType?: string,
) => {
  return useQuery<CashStats>({
    queryKey: cashKeys.stats(from, to, closingType),
    queryFn: async () => {
      const page = await getCashSessions(from, to, closingType, 1, 100);
      return computeCashStats(page.data);
    },
  });
};
