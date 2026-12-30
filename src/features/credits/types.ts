// ---------------------------------------------------------------------------
// Tipos del módulo Créditos (rediseño sin parcialidades, 2026-12-18).
//
// El crédito ya NO se divide en pagos semanales: es un solo monto
// (total del pedido − anticipo) con UN vencimiento = fecha de creación
// + semanas elegidas (2/4/6/8), redondeado al sábado siguiente.
// Ejemplo: creado el viernes 18 dic 2026 a 4 semanas, vence el
// sábado 16 ene 2027. El cliente abona cuando quiera, lo que quiera,
// hasta saldar (tope = saldo). El estatus lo deriva el backend:
// - AL_CORRIENTE: tiene saldo y aún no vence.
// - VENCIDO: tiene saldo y el vencimiento ya pasó.
// - SALDADO: saldo en cero.
// ---------------------------------------------------------------------------

export type CreditPaymentMethod = "EFECTIVO" | "TRANSFERENCIA" | "DEPOSITO";

export const CREDIT_PAYMENT_LABELS: Record<CreditPaymentMethod, string> = {
  EFECTIVO: "Efectivo",
  TRANSFERENCIA: "Transferencia",
  DEPOSITO: "Depósito",
};

// CreditStatus = estatusDelCredito: derivado en el backend, nunca se
// guarda a mano en el frontend.
export type CreditStatus = "AL_CORRIENTE" | "VENCIDO" | "SALDADO";

export const CREDIT_STATUS_LABELS: Record<CreditStatus, string> = {
  AL_CORRIENTE: "Al corriente",
  VENCIDO: "Vencido",
  SALDADO: "Saldado",
};

// CreditCustomer = clienteDelCredito: lo mínimo para mostrar y para el
// WhatsApp (nombre y teléfono).
export interface CreditCustomer {
  id: string;
  name: string | null;
  phone: string | null;
}

// Credit = credito: la forma pública que devuelve el backend (listado,
// detalle y corte). Todo el dinero va en centavos, como en el resto de
// la API; la UI formatea con formatMoney.
export interface Credit {
  id: string;
  orderId: string;
  // orderFolio = folio de la orden del crédito (null si la orden ya no existe).
  orderFolio: string | null;
  // Cliente en campos planos, como lo manda el backend.
  customerId: string;
  customerName: string | null;
  customerPhone: string | null;
  // totalCents = monto total del crédito (total del pedido − anticipo).
  totalCents: number;
  // paidCents = abonado: suma de los abonos registrados.
  paidCents: number;
  // remainingCents = saldo pendiente: totalCents − paidCents.
  remainingCents: number;
  // pendingCents = alias de remainingCents (compatibilidad).
  pendingCents: number;
  // weeks = semanas del plazo (2, 4, 6 u 8): se fijaron al crear la
  // orden y solo sirven para calcular el vencimiento; ya no dividen
  // el monto.
  weeks: number;
  // dueDate = fechaDeVencimiento (ISO): creación + semanas, redondeada
  // al sábado siguiente.
  dueDate: string;
  // nextDueDate = alias de dueDate; null cuando ya está saldado.
  nextDueDate: string | null;
  status: CreditStatus;
  // isOverdue = ¿está vencido? (status === 'VENCIDO', atajo del backend).
  isOverdue: boolean;
  // daysOverdue = díasDeAtraso: 0 si no está vencido.
  daysOverdue: number;
  // payments = historial de abonos: solo viene en el detalle
  // (GET /credits/:id) y en la respuesta de registrar un abono.
  payments?: CreditPayment[];
  createdAt: string;
  updatedAt: string;
  // --- Alias para la página de Créditos anterior (los llena mapCredit
  // en api.ts; el backend no los manda con estos nombres) ---
  // folio = alias de orderFolio.
  folio?: string | null;
  // overdue = alias de isOverdue.
  overdue?: boolean;
}

// creditStatusText = textoDelEstatus: la etiqueta que se muestra en el
// chip. Un vencido dice hace cuántos días venció ("Vencido hace 3 días").
export const creditStatusText = (
  credit: Pick<Credit, "status" | "daysOverdue">,
): string => {
  if (credit.status !== "VENCIDO") return CREDIT_STATUS_LABELS[credit.status];
  if (credit.daysOverdue <= 0) return CREDIT_STATUS_LABELS.VENCIDO;
  return credit.daysOverdue === 1
    ? "Vencido hace 1 día"
    : `Vencido hace ${credit.daysOverdue} días`;
};

// CreditByCustomer = crédito agrupado por cliente (lo que devuelve
// GET /credits/by-customer): un cliente con sus totales reales y TODOS
// sus créditos. `totalCreditCents` es el total a crédito del cliente
// (suma de sus créditos); `total` del sobre es la cantidad de CLIENTES.
export interface CreditByCustomer {
  customerId: string;
  customerName: string | null;
  customerPhone: string | null;
  totalCreditCents: number;
  paidCents: number;
  pendingCents: number;
  credits: Credit[];
}

// CreditCorteResumen = resumenDelCorte: los totales del corte de sábado
// (solo créditos con saldo > 0).
export interface CreditCorteResumen {
  // totalPorCobrarCents = todo el saldo pendiente de todos los clientes.
  totalPorCobrarCents: number;
  // alCorrienteCents = saldo de créditos que aún no vencen.
  alCorrienteCents: number;
  // vencidoCents = saldo de créditos ya vencidos.
  vencidoCents: number;
  // clientesConSaldo = cuántos clientes deben algo.
  clientesConSaldo: number;
  // creditosVencidos = cuántos créditos están vencidos.
  creditosVencidos: number;
}

// CreditCorteCliente = clienteEnElCorte: un cliente con sus totales y
// sus créditos con saldo. El backend manda los clientes con vencidos
// primero.
export interface CreditCorteCliente {
  customer: CreditCustomer;
  totalCents: number;
  paidCents: number;
  remainingCents: number;
  // overdueCents = cuánto de su saldo ya está vencido (0 si va al corriente).
  overdueCents: number;
  credits: Credit[];
}

// CreditCorte = corteDeCreditos: lo que devuelve GET /credits/corte.
export interface CreditCorte {
  resumen: CreditCorteResumen;
  clientes: CreditCorteCliente[];
}

// CreditPayment = abonoDeCredito: un renglón del historial de pagos.
export interface CreditPayment {
  id: string;
  amountCents: number;
  method: CreditPaymentMethod;
  // Cuenta destino del pago (transferencia/depósito) y su etiqueta foto
  // ("Titular ····4821"); en efectivo van en null.
  bankAccountId?: string | null;
  bankAccountLabel?: string | null;
  paidAt?: string;
  note?: string | null;
  createdByUserId?: string | null;
  createdAt: string;
}

// CreditPaymentInput = datosDelAbono: cualquier monto > 0 con tope en
// el saldo.
export interface CreditPaymentInput {
  amountCents: number;
  method: CreditPaymentMethod;
  // bankAccountId = cuenta destino: obligatoria en transferencia/
  // depósito (cuenta activa), prohibida en efectivo (422).
  bankAccountId?: string;
}

// RegisterCreditPaymentResult = resultadoDeRegistrarAbono: el crédito
// actualizado tras el abono.
export interface RegisterCreditPaymentResult extends Credit {
  // cashSessionMissing = falta caja: el abono quedó registrado pero no
  // entró a caja porque no hay sesión abierta (solo viene si aplica).
  cashSessionMissing?: boolean;
}

export type CreditSortBy = "createdAt" | "customerName";
export type CreditSortOrder = "ASC" | "DESC";

// CREDIT_SORT_LABELS = etiquetasDelOrden: lo que se lee en el Select.
export const CREDIT_SORT_LABELS: Record<CreditSortBy, string> = {
  createdAt: "Fecha de creación",
  customerName: "Cliente",
};

// CreditsFilters = filtrosDeCreditos: UN solo objeto para los dos
// listados (individual y por cliente). Todos los campos son
// opcionales; los hooks ponen los defaults (page 1, limit 10,
// sortBy 'createdAt', sortOrder 'DESC', sin fechas).
export interface CreditsFilters {
  // status = estatus: '' o ausente = todos.
  status?: string;
  // search = busqueda: folio, cliente o teléfono (lo resuelve el backend).
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: CreditSortBy;
  sortOrder?: CreditSortOrder;
  // from = desde / to = hasta: 'YYYY-MM-DD' o '' (sin filtro).
  from?: string;
  to?: string;
}

// PaginatedCredits = creditosPaginados: la envoltura de paginación del
// listado, igual que la de órdenes (data + total + totalPages).
export interface PaginatedCredits<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
