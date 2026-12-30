// PENDING_STATUSES = estatusPendientes: los estatus activos en el orden

import type { OrderStatus } from "../orders/types";
import type {
  CollectedByMethodCents,
  DashboardRevenueDay,
  DashboardStats,
  DashboardStatusCount,
  PendingByStatus,
  PendingOrderStatus,
} from "./types";

// del flujo del taller (el mismo de las columnas del Kanban).
export const PENDING_STATUSES: PendingOrderStatus[] = [
  "PENDIENTE",
  "EN_DISENO",
  "CORTE_IMPRESION",
  "ARMADO",
  "LISTO_PARA_ENTREGA",
];

// isRecord = esObjeto: true si el valor es un objeto plano (no null ni
// arreglo), para leer sus campos sin tronar.
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// toSafeNumber = aNumeroSeguro: convierte lo que venga (número, texto
// numérico, undefined, null, NaN) en un número finito; si no se puede,
// devuelve 0. Es la pieza que evita el NaN en pantalla.
export const toSafeNumber = (value: unknown): number => {
  const n = typeof value === "string" ? Number(value) : (value as number);
  return typeof n === "number" && Number.isFinite(n) ? n : 0;
};

// emptyCollectedByMethod = cobradoPorMetodoVacio: el desglose en ceros,
// para cuando el backend viejo no lo manda.
export const emptyCollectedByMethod = (): CollectedByMethodCents => ({
  EFECTIVO: 0,
  TRANSFERENCIA: 0,
  DEPOSITO: 0,
});

// normalizeCollectedByMethod = normalizarCobradoPorMetodo: toma el
// desglose crudo (o nada) y devuelve los tres métodos con número seguro.
export const normalizeCollectedByMethod = (
  raw: unknown,
): CollectedByMethodCents => {
  if (!isRecord(raw)) return emptyCollectedByMethod();
  return {
    EFECTIVO: toSafeNumber(raw.EFECTIVO),
    TRANSFERENCIA: toSafeNumber(raw.TRANSFERENCIA),
    DEPOSITO: toSafeNumber(raw.DEPOSITO),
  };
};

// emptyPendingByStatus = pendientesPorEstatusVacio: los cinco estatus
// activos en cero.
export const emptyPendingByStatus = (): PendingByStatus => ({
  PENDIENTE: 0,
  EN_DISENO: 0,
  CORTE_IMPRESION: 0,
  ARMADO: 0,
  LISTO_PARA_ENTREGA: 0,
});

// normalizePendingByStatus = normalizarPendientesPorEstatus: si el
// backend manda pendingByStatus se usa ese (con números seguros); si no
// viene (backend viejo), se deriva de ordersByStatus, que ya traía el
// conteo de hoy por estatus.
export const normalizePendingByStatus = (
  raw: unknown,
  ordersByStatus: DashboardStatusCount[],
): PendingByStatus => {
  const result = emptyPendingByStatus();
  if (isRecord(raw)) {
    for (const status of PENDING_STATUSES) {
      result[status] = toSafeNumber(raw[status]);
    }
    return result;
  }
  for (const entry of ordersByStatus) {
    if ((PENDING_STATUSES as OrderStatus[]).includes(entry.status)) {
      result[entry.status as PendingOrderStatus] = toSafeNumber(entry.count);
    }
  }
  return result;
};

// normalizeRevenueDay = normalizarDiaDeIngresos: un día de la gráfica
// con todos sus números seguros y el desglose por método (ceros si el
// backend viejo no lo manda por día).
const normalizeRevenueDay = (raw: unknown): DashboardRevenueDay => {
  const day = isRecord(raw) ? raw : {};
  return {
    date: typeof day.date === "string" ? day.date : "",
    ordersCount: toSafeNumber(day.ordersCount),
    revenueCents: toSafeNumber(day.revenueCents),
    collectedCents: toSafeNumber(day.collectedCents),
    collectedByMethodCents: normalizeCollectedByMethod(
      day.collectedByMethodCents,
    ),
  };
};

// normalizeStatusCount = normalizarConteoPorEstatus: una fila de la dona
// de estatus con conteo seguro.
const normalizeStatusCount = (raw: unknown): DashboardStatusCount => {
  const entry = isRecord(raw) ? raw : {};
  return {
    status: (typeof entry.status === "string"
      ? entry.status
      : "PENDIENTE") as OrderStatus,
    count: toSafeNumber(entry.count),
  };
};

// normalizeDashboardStats = normalizarEstadisticas: convierte la
// respuesta cruda del backend (nueva o vieja) en un DashboardStats
// completo y seguro para pintar. Nunca truena y nunca deja un NaN:
// lo que falte se rellena con 0 (o null en la caja esperada, que la
// página ya sabe mostrar como "Sin caja abierta").
export const normalizeDashboardStats = (raw: unknown): DashboardStats => {
  const root = isRecord(raw) ? raw : {};
  const period = isRecord(root.period) ? root.period : {};
  const kpis = isRecord(root.kpis) ? root.kpis : {};

  const ordersByStatus = Array.isArray(root.ordersByStatus)
    ? root.ordersByStatus.map(normalizeStatusCount)
    : [];

  // Los campos nuevos pueden venir dentro de kpis o en la raíz según
  // cómo quede el backend; se aceptan los dos lugares.
  const collectedByMethodRaw =
    kpis.collectedByMethodCents ?? root.collectedByMethodCents;
  const refundsByMethodRaw =
    kpis.refundsByMethodCents ?? root.refundsByMethodCents;
  const receivableRaw = kpis.receivableCents ?? root.receivableCents;
  const pendingByStatusRaw = root.pendingByStatus ?? kpis.pendingByStatus;

  return {
    period: {
      from: typeof period.from === "string" ? period.from : "",
      to: typeof period.to === "string" ? period.to : "",
    },
    kpis: {
      ordersCount: toSafeNumber(kpis.ordersCount),
      revenueCents: toSafeNumber(kpis.revenueCents),
      collectedCents: toSafeNumber(kpis.collectedCents),
      collectedByMethodCents: normalizeCollectedByMethod(collectedByMethodRaw),
      refundsByMethodCents: normalizeCollectedByMethod(refundsByMethodRaw),
      deliveredCount: toSafeNumber(kpis.deliveredCount),
      pendingCount: toSafeNumber(kpis.pendingCount),
      cancelledCount: toSafeNumber(kpis.cancelledCount),
      averageTicketCents: toSafeNumber(kpis.averageTicketCents),
      newCustomersCount: toSafeNumber(kpis.newCustomersCount),
      pendingCreditCents: toSafeNumber(kpis.pendingCreditCents),
      overdueCreditsCount: toSafeNumber(kpis.overdueCreditsCount),
      // La caja esperada conserva su null: null = no hay caja abierta,
      // y eso no es lo mismo que $0.00 en caja.
      cashExpectedCents:
        kpis.cashExpectedCents === null || kpis.cashExpectedCents === undefined
          ? null
          : toSafeNumber(kpis.cashExpectedCents),
      receivableCents: toSafeNumber(receivableRaw),
    },
    revenueByDay: Array.isArray(root.revenueByDay)
      ? root.revenueByDay.map(normalizeRevenueDay)
      : [],
    ordersByStatus,
    pendingByStatus: normalizePendingByStatus(
      pendingByStatusRaw,
      ordersByStatus,
    ),
  };
};
