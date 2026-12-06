export type CreditPaymentMethod = "EFECTIVO" | "TRANSFERENCIA" | "DEPOSITO";

export const CREDIT_PAYMENT_LABELS: Record<CreditPaymentMethod, string> = {
  EFECTIVO: "Efectivo",
  TRANSFERENCIA: "Transferencia",
  DEPOSITO: "Depósito",
};

export type InstallmentStatus = "PENDIENTE" | "PAGADA" | "VENCIDA";

export const INSTALLMENT_STATUS_LABELS: Record<InstallmentStatus, string> = {
  PENDIENTE: "Pendiente",
  PAGADA: "Pagada",
  VENCIDA: "Vencida",
};

export interface Credit {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  orderId?: string | null;
  folio?: string | null;
  totalCents: number;
  paidCents: number;
  pendingCents: number;
  // totalCreditCents: number;
  weeks: number;
  nextDueDate?: string | null;
  overdue: boolean;
  createdAt: string;
}
export interface CustomerGroup {
  customerId: string;
  customerName: string;
  customerPhone: string;
  totalCents: number;
  totalCreditCents: number;
  paidCents: number;
  pendingCents: number;
  nextDueDate: string | null;
  overdue: boolean;
  credits: Credit[];
}

export interface CreditPayment {
  id: string;
  amountCents: number;
  method: CreditPaymentMethod;
  createdAt: string;
}

export interface Installment {
  number: number;
  dueDate: string;
  amountCents: number;
  paidCents: number;
  status: InstallmentStatus;
}

export interface CreditPaymentInput {
  amountCents: number;
  method: CreditPaymentMethod;
}

/**
 * Plan semanal sugerido (cuando el backend aún no devuelve installments):
 * el pendiente se divide en N semanas; cada semana vence 7 días después
 * de la anterior y el monto es ceil(pendiente / N), con la última semana
 * ajustando el resto para que la suma sea exacta.
 */
export const buildWeeklyPlan = (
  pendingCents: number,
  weeks: number,
  startFrom: Date = new Date(),
): Installment[] => {
  if (pendingCents <= 0 || weeks <= 0) return [];
  const weekly = Math.ceil(pendingCents / weeks);
  const plan: Installment[] = [];
  let remaining = pendingCents;
  const day = startFrom.getDate() ? startFrom.getDay() : 0;
  const daysUntil = (6 - day + 7) % 7 || 7;
  const firstDue = new Date(startFrom);
  firstDue.setDate(firstDue.getDate() + daysUntil);
  for (let i = 1; i <= weeks; i += 1) {
    const amount = i === weeks ? remaining : Math.min(weekly, remaining);
    const due = new Date(firstDue);
    due.setDate(due.getDate() + (i - 1) * 7);
    plan.push({
      number: i,
      dueDate: due.toISOString(),
      amountCents: amount,
      paidCents: 0,
      status: "PENDIENTE",
    });
    remaining -= amount;
  }
  return plan;
};

/** Texto de WhatsApp para recordar un cobro semanal. */
export const creditReminderText = (
  credit: Credit,
  weeklyCents: number,
): string =>
  `Hola ${credit.customerName}, le recordamos su pago semanal de ${new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(weeklyCents / 100)} por su pedido${credit.folio ? ` ${credit.folio}` : ""} en la imprenta. Su saldo pendiente es de ${new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(credit.pendingCents / 100)}. ¡Gracias!`;
/**
 * CreditByCustomer = crédito agrupado por cliente (lo que devuelve
 * GET /credits/by-customer): un cliente con sus totales reales y TODOS
 * sus créditos. `totalCreditCents` es el total a crédito del cliente
 * (suma de sus créditos); `total` del sobre es la cantidad de CLIENTES.
 */

export interface CreditByCustomer {
  customerId: string;
  customerName: string | null;
  customerPhone: string | null;
  totalCreditCents: number;
  paidCents: number;
  pendingCents: number;
  credits: Credit[];
}

/**
 * isCreditOverdue = ¿el crédito está vencido? Tiene saldo pendiente y
 * su próximo cobro ya pasó. El backend no lo calcula en el listado
 * (no trae las parcialidades), así que se deriva aquí de nextDueDate.
 */
export const isCreditOverdue = (
  credit: Pick<Credit, "pendingCents" | "nextDueDate">,
): boolean =>
  credit.pendingCents > 0 &&
  !!credit.nextDueDate &&
  new Date(credit.nextDueDate).getTime() < Date.now();
