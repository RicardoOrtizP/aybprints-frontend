import type { Order } from "./types";

export type PaymentType = "EFECTIVO" | "TRANSFERENCIA" | "CREDITO";

/** DepositMethod = cómo se pagó el anticipo. El anticipo solo se
 *  pregunta al crear (no es editable): con pago EFECTIVO es EFECTIVO;
 *  con TRANSFERENCIA se elige entre TRANSFERENCIA y DEPOSITO; a
 *  CRÉDITO se elige entre los tres. Sin anticipo no se manda. */
export type DepositMethod = "EFECTIVO" | "TRANSFERENCIA" | "DEPOSITO";

export const DEPOSIT_METHOD_LABELS: Record<DepositMethod, string> = {
  EFECTIVO: "Efectivo",
  TRANSFERENCIA: "Transferencia",
  DEPOSITO: "Depósito",
};
/** PaymentMethod = método de pago de un abono o una devolución.
 *  Es EXACTAMENTE el mismo conjunto que DepositMethod (cómo se pagó el
 *  anticipo): efectivo, transferencia o depósito. Se aliasa en vez de
 *  redefinir para que haya una sola fuente de verdad; el nombre nuevo
 *  existe porque "deposit" (anticipo) no describe un abono posterior.
 *  OJO: no confundir con PaymentType, que es cómo se pactó la orden
 *  (EFECTIVO | TRANSFERENCIA | CREDITO). */

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> =
  DEPOSIT_METHOD_LABELS;

/** PaymentMethod = método de pago de un abono o una devolución.
 *  Es EXACTAMENTE el mismo conjunto que DepositMethod (cómo se pagó el
 *  anticipo): efectivo, transferencia o depósito. Se aliasa en vez de
 *  redefinir para que haya una sola fuente de verdad; el nombre nuevo
 *  existe porque "deposit" (anticipo) no describe un abono posterior.
 *  OJO: no confundir con PaymentType, que es cómo se pactó la orden
 *  (EFECTIVO | TRANSFERENCIA | CREDITO). */
export type PaymentMethod = DepositMethod;
/** Datos para registrar un abono (POST /orders/:id/payments). */
export interface RegisterOrderPaymentInput {
  amountCents: number;
  method: PaymentMethod;
  /** Cuenta destino: obligatoria en transferencia/depósito, prohibida en efectivo. */
  bankAccountId?: string;
  reference?: string;
}

/** Respuesta de registrar un abono: la orden ya con el saldo actualizado. */
export interface RegisterOrderPaymentResult {
  order: Order;
  payment: OrderPayment;
  // cashSessionMissing = falta caja: el abono quedó registrado pero no
  // entró a caja porque no hay sesión abierta (solo viene si aplica).
  cashSessionMissing?: boolean;
}

export interface OrderCreditPayment {
  id: string;
  amountCents: number;
  method: PaymentMethod;
  bankAccountId: string | null;
  bankAccountLabel: string | null;
  paidAt: string;
  createdAt: string;
}
/** Historial de dinero de la orden (GET /orders/:id/payments), recientes primero. */
export interface OrderPaymentsHistory {
  payments: OrderPayment[];
  refunds: OrderRefund[];
  creditPayments: OrderCreditPayment[];
}

/** Devolución al cancelar (parte de POST /orders/:id/cancel). */
export interface CancelOrderRefundInput {
  amountCents: number;
  method?: PaymentMethod;
  bankAccountId?: string;
  reference?: string;
}

/** Respuesta de cancelar: la orden cancelada y la devolución, si hubo. */
export interface CancelOrderResult {
  order: Order;
  refund: OrderRefund | null;
  cashSessionMissing?: boolean;
}

// ---------------------------------------------------------------------------
// Abonos y devoluciones de una orden (contrato del backend).
// - Abono (OrderPayment): pago posterior al anticipo, solo en órdenes
//   SIN crédito (en crédito se abona a las parcialidades). Baja el saldo.
// - Devolución (OrderRefund): dinero que se regresa al cancelar, con
//   tope en lo pagado (anticipo + abonos).
// En transferencia/depósito la cuenta destino es obligatoria y debe
// estar activa; en efectivo no se manda cuenta (el backend da 422).
// bankAccountLabel es la foto de la cuenta ("Titular ····4821"): se
// muestra tal cual, aunque la cuenta se desactive o se edite después.
// ---------------------------------------------------------------------------

export interface OrderPayment {
  id: string;
  orderId: string;
  amountCents: number;
  method: PaymentMethod;
  bankAccountId: string | null;
  bankAccountLabel: string | null;
  reference: string | null;
  createdByUserId: string | null;
  createdAt: string;
}

export interface OrderRefund {
  id: string;
  orderId: string;
  amountCents: number;
  method: PaymentMethod;
  bankAccountId: string | null;
  bankAccountLabel: string | null;
  reference: string | null;
  createdByUserId: string | null;
  createdAt: string;
}
