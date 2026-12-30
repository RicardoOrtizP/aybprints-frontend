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
/** Método de pago de un movimiento de caja.
 * El backend devuelve 'EFECTIVO' | 'TRANFERENCIA' |'DEPOSITO', o null
 * en los movimientos manuales viejos: eran dinero fisico en la gaveta,
 * así que en la UI null se trata como EFECTIVO
 */
export type CashPaymentMethod = "EFECTIVO" | "TRANSFERENCIA" | "DEPOSITO";
export const CASH_PAYMENT_METHOD_LABELS: Record<CashPaymentMethod, string> = {
  EFECTIVO: "Efectivo",
  TRANSFERENCIA: "Transferencia",
  DEPOSITO: "Depósito",
};

// paymentMethodLabel = etiquetaDelMétodoDePago: el texto que se muestra
// junto a cada movimiento. null (manual viejo) o un valor desconocido
// se muestran como 'Efectivo', porque ese dinero estaba en la gaveta.
export const paymentMethodLabel = (method?: string | null): string => {
  if (
    method === "TRANSFERENCIA" ||
    method === "DEPOSITO" ||
    method === "EFECTIVO"
  ) {
    return CASH_PAYMENT_METHOD_LABELS[method];
  }
  return CASH_PAYMENT_METHOD_LABELS.EFECTIVO;
};

export interface CashMovement {
  id: string;
  cashSessionId: string;
  type: CashMovementType;
  concept: string;
  amountCents: number;
  // paymentMethod?: string | null;
  paymentMethod?: "EFECTIVO" | "TRANSFERENCIA" | "DEPOSITO" | null;
  bankAccountId?: string | null;
  bankAccountLabel?: string | null;
  orderId?: string | null;
  creditPaymentId?: string | null;
  createdByUserId?: string | null;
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

/**Ingresos por método de pago (en centavos). Solo INGRESOS: los GASTOS
 * son salidas de efectivo físico y no se desglosan por método
 */
export type IncomeByMethod = Record<CashPaymentMethod, number>;
export const emptyIncomeByMethod = (): IncomeByMethod => ({
  EFECTIVO: 0,
  TRANSFERENCIA: 0,
  DEPOSITO: 0,
});

// resolveMovementMethod = métodoDelMovimiento: el método real de un
// movimiento. Solo TRANSFERENCIA y DEPOSITO son dinero de banco;
// cualquier otro valor (null de los manuales viejos, 'EFECTIVO' o un
// valor desconocido) es EFECTIVO: ese dinero estaba en la gaveta.
// Es la MISMA regla de expectedCash (types.ts) y de paymentMethodLabel.
export function resolveMovementMethod(
  movement: CashMovement,
): CashPaymentMethod {
  return movement.paymentMethod === "TRANSFERENCIA" ||
    movement.paymentMethod === "DEPOSITO"
    ? movement.paymentMethod
    : "EFECTIVO";
}

// computeIncomeByMethod = calcularIngresosPorMétodo: suma los INGRESOS
// de una lista de movimientos por su método de pago. Los movimientos
// sin método (null, manuales viejos) cuentan como EFECTIVO: era dinero
// físico en la gaveta. Los GASTOS no entran: son salidas de efectivo.
export function computeIncomeByMethod(
  movements: CashMovement[],
): IncomeByMethod {
  const byMethod = emptyIncomeByMethod();
  for (const m of movements) {
    if (m.type !== "INGRESO") continue;
    byMethod[resolveMovementMethod(m)] += m.amountCents;
  }
  return byMethod;
}

export const expectedCash = (session: CashSession): number => {
  return session.movements
    .filter((m) => m.paymentMethod == null || m.paymentMethod === "EFECTIVO")
    .reduce(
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
  incomeByMethod: IncomeByMethod;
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
  incomeByMethod: emptyIncomeByMethod(),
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
    // Desglose por método: solo suma si la sesión trae movimientos
    // (el listado del historial no los trae: ahí queda en 0).
    const byMethod = computeIncomeByMethod(s.movements ?? []);
    stats.incomeByMethod.EFECTIVO += byMethod.EFECTIVO;
    stats.incomeByMethod.TRANSFERENCIA += byMethod.TRANSFERENCIA;
    stats.incomeByMethod.DEPOSITO += byMethod.DEPOSITO;
  }

  stats.netCents = stats.totalExpectedCents - stats.totalOpeningCents;
  stats.averageDifferenceCents =
    stats.totalSessions > 0
      ? Math.round(stats.totalDifferenceCents / stats.totalSessions)
      : 0;
  return stats;
}

// ---------------------------------------------------------------------------
// Neto por método y por cuenta destino (página de Caja)
// OJO con la diferencia contra computeIncomeByMethod:
//   - computeIncomeByMethod = SOLO ingresos (cuánto entró por método).
//   - computeNetByMethod    = ingresos − gastos (cuánto QUEDÓ por
//     método). Es el número de las tarjetas "Transferencias" y
//     "Depósitos": si hubo una devolución por transferencia, el neto
//     baja; el ingreso bruto no lo mostraría.
// Ninguno de los dos afecta el esperado en caja: ese sigue siendo solo
// efectivo (expectedCash en types.ts). Transferencia y depósito son
// dinero del banco, no de la gaveta.
// ---------------------------------------------------------------------------

// Neto por método de pago (en centavos, puede ser negativo).
export type NetByMethod = Record<CashPaymentMethod, number>;

export const emptyNetByMethod = (): NetByMethod => ({
  EFECTIVO: 0,
  TRANSFERENCIA: 0,
  DEPOSITO: 0,
});

// signedAmountCents = montoConSigno: + si es INGRESO, − si es GASTO.
// amountCents siempre viene positivo del backend; el signo lo pone el
// tipo de movimiento.
export const signedAmountCents = (movement: CashMovement): number =>
  movement.type === "INGRESO" ? movement.amountCents : -movement.amountCents;

// computeNetByMethod = calcularNetoPorMétodo: ingresos − gastos de
// cada método en la sesión. null (manual viejo) cuenta como EFECTIVO,
// igual que en todo el módulo.
export function computeNetByMethod(movements: CashMovement[]): NetByMethod {
  const byMethod = emptyNetByMethod();
  for (const m of movements) {
    byMethod[resolveMovementMethod(m)] += signedAmountCents(m);
  }
  return byMethod;
}

// Neto de una cuenta destino dentro de un método de banco.
export interface BankAccountNet {
  /** Método de banco: 'TRANSFERENCIA' o 'DEPOSITO'. */
  method: "TRANSFERENCIA" | "DEPOSITO";
  /** Id de la cuenta si el backend lo mandó; null si no vino. */
  bankAccountId: string | null;
  /**
   * Etiqueta foto de la cuenta ("Titular ····4821"). Si el movimiento
   * de banco no trae etiqueta (dato viejo o incompleto) se agrupa
   * bajo 'Sin cuenta destino' para que el neto igual cuadre.
   */
  bankAccountLabel: string;
  /** Ingresos − gastos de esa cuenta en ese método (centavos). */
  netCents: number;
  /** Cuántos movimientos componen ese neto. */
  movementsCount: number;
}

// computeNetByBankAccount = calcularNetoPorCuentaDestino: agrupa los
// movimientos de banco (transferencia/depósito) por método + cuenta
// destino y suma su neto. El efectivo NO entra: no tiene cuenta
// destino y ya vive en el esperado en caja.
// - Si pasas `method`, devuelve solo ese método (lo que pide cada
//   tarjeta KPI); sin método devuelve transferencia y depósito.
// - La clave de agrupación es la etiqueta foto (bankAccountLabel):
//   es lo que se muestra y sobrevive aunque la cuenta se desactive.
// - Orden: de mayor a menor neto, para ver primero la cuenta fuerte.
export function computeNetByBankAccount(
  movements: CashMovement[],
  method?: "TRANSFERENCIA" | "DEPOSITO",
): BankAccountNet[] {
  const groups = new Map<string, BankAccountNet>();
  for (const m of movements) {
    const movementMethod = resolveMovementMethod(m);
    if (movementMethod === "EFECTIVO") continue;
    if (method && movementMethod !== method) continue;
    const label = m.bankAccountLabel?.trim() || "Sin cuenta destino";
    const key = `${movementMethod}|${label}`;
    const group = groups.get(key) ?? {
      method: movementMethod,
      bankAccountId: m.bankAccountId ?? null,
      bankAccountLabel: label,
      netCents: 0,
      movementsCount: 0,
    };
    group.netCents += signedAmountCents(m);
    group.movementsCount += 1;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.netCents - a.netCents);
}

// ---------------------------------------------------------------------------
// Pestañas de la lista de movimientos
// TODO = todos; EFECTIVO = solo lo de la gaveta (incluye null, los
// manuales viejos); TRANSFERENCIA / DEPOSITO = solo ese método.
// ---------------------------------------------------------------------------
export type CashMovementTab = "TODO" | CashPaymentMethod;

// filterMovementsByTab = filtrarMovimientosPorPestaña: los movimientos
// que se ven en una pestaña, en el orden en que llegaron (el backend
// ya los manda del más reciente al más antiguo; aquí no se reordena).
export function filterMovementsByTab(
  movements: CashMovement[],
  tab: CashMovementTab,
): CashMovement[] {
  if (tab === "TODO") return movements;
  return movements.filter((m) => resolveMovementMethod(m) === tab);
}

// countMovementsByTab = contarMovimientosPorPestaña: cuántos
// movimientos tiene cada pestaña, para pintar el conteo en la
// etiqueta ("Transferencias (3)") sin filtrar cuatro veces.
export function countMovementsByTab(
  movements: CashMovement[],
): Record<CashMovementTab, number> {
  const counts: Record<CashMovementTab, number> = {
    TODO: movements.length,
    EFECTIVO: 0,
    TRANSFERENCIA: 0,
    DEPOSITO: 0,
  };
  for (const m of movements) {
    counts[resolveMovementMethod(m)] += 1;
  }
  return counts;
}
