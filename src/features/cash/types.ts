export type CashClosingType = "DIARIO" | "SEMANAL" | "MENSUAL";
export const CASH_CLOSING_LABELS: Record<CashClosingType, string> = {
  DIARIO: "Diario",
  SEMANAL: "Semanal",
  MENSUAL: "Mensual",
};
export type CashMovementType = "INGRESO" | "GASTO";

export const CASH_MOVEMENT_LABELS: Record<CashMovementType, string> = {
  INGRESO: "Ingreso",
  GASTO: "Gasto / salida",
};

export interface CashMovement {
  id: string;
  type: CashMovementType;
  concept: string;
  amountCents: number;
  createdAt: string;
}
export interface CashSession {
  id: string;
  status: "ABIERTA" | "CERRADA";
  openingCents: number;
  expectedCents: number;
  countedCents?: number | null;
  differenceCents?: number | null;
  closingType?: CashClosingType | null;
  openedAt: string;
  closedAt?: string | null;
  movements: CashMovement[];
}
export interface OpenCashInput {
  openingCents: number;
}
export interface CashMovementInput {
  type: CashMovementType;
  concept: string;
  amountCents: number;
}
export interface CloseCashInput {
  countedCents: number;
  closingType: CashClosingType;
}

export const expectedCash = (session: CashSession): number => {
  return session.movements.reduce(
    (acc, m) => acc + (m.type === "INGRESO" ? m.amountCents : -m.amountCents),
    session.openingCents,
  );
};

// cash stats
export interface CashStats {
  totalSessions: number; /** Sesiones cerradas en el periodo. */
  totalOpeningCents: number; /** Suma de las aperturas (lo que se puso al abrir cada caja). */
  totalExpectedCents: number; /** Suma de lo esperado (apertura + ingresos − gastos, según el sistema). */
  totalCountedCents: number; /** Suma de lo contado en los arqueos. */
  totalDifferenceCents: number; /** Suma de las diferencias (contado − esperado): + sobrante, − faltante. */
  netCents: number; /** Movimiento neto del periodo = esperado − apertura (ingresos − gastos). */
  sessionsWithShortage: number; /** Sesiones con faltante (diferencia < 0). */
  sessionsWithSurplus: number; /** Sesiones con sobrante (diferencia > 0). */
  sessionsExact: number; /** Sesiones exactas (diferencia = 0). */
  averageDifferenceCents: number; /** Diferencia promedio por sesión (en centavos, puede ser negativa). */
  byClosingType: Record<
    CashClosingType,
    number
  >; /** Cuántas sesiones de cada tipo de cierre. */
}

export const emptyCashStats = (): CashStats => ({
  totalSessions: 0,
  totalOpeningCents: 0,
  totalExpectedCents: 0,
  totalCountedCents: 0,
  totalDifferenceCents: 0,
  netCents: 0,
  sessionsWithShortage: 0,
  sessionsWithSurplus: 0,
  sessionsExact: 0,
  averageDifferenceCents: 0,
  byClosingType: { DIARIO: 0, SEMANAL: 0, MENSUAL: 0 },
});

// computeCashStats = calcularEstadísticasDeCaja: suma y clasifica las
// sesiones que recibe. Los null (contado/diferencia de una sesión sin
// arqueo) se tratan como 0 para no romper la suma.
export function computeCashStats(sessions: CashSession[]): CashStats {
  const stats = emptyCashStats();
  stats.totalSessions = sessions.length;

  for (const s of sessions) {
    const counted = s.countedCents ?? 0;
    const difference = s.differenceCents ?? 0;
    stats.totalOpeningCents += s.openingCents;
    stats.totalExpectedCents += s.expectedCents;
    stats.totalCountedCents += counted;
    stats.totalDifferenceCents += difference;
    if (difference < 0) stats.sessionsWithShortage += 1;
    else if (difference > 0) stats.sessionsWithSurplus += 1;
    else stats.sessionsExact += 1;
    if (s.closingType) stats.byClosingType[s.closingType] += 1;
  }

  stats.netCents = stats.totalExpectedCents - stats.totalOpeningCents;
  stats.averageDifferenceCents =
    stats.totalSessions > 0
      ? Math.round(stats.totalDifferenceCents / stats.totalSessions)
      : 0;
  return stats;
}
