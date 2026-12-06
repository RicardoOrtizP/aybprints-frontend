// ---------------------------------------------------------------------------
// Totales de la orden: un solo lugar para el cálculo, reutilizado por la
// página de nueva orden (resumen en vivo) y por el envío del formulario.
// El formulario trabaja en pesos; la API trabaja en centavos.
// ---------------------------------------------------------------------------

import { pesosToCents } from "../../../lib/format";
import type { DiscountType } from "../types";

/** OrderSummary = resumen de la orden: todos los montos en centavos. */
export interface OrderSummary {
  subtotalCents: number; // subtotal: suma de (cantidad × costo unitario)
  discountCents: number; // descuento aplicado (0 si no hay)
  discountPercent?: number;
  ivaCents: number; // IVA 16%, solo cuando se factura
  totalCents: number; // total general a pagar
  depositCents: number; // anticipo ya pagado
  balanceCents: number; // saldo pendiente (nunca negativo)
}

/**
 * computeOrderSummary = calcularResumenDeOrden
 * Recibe los artículos del formulario (pesos) y devuelve el resumen en centavos.
 * - Descuento PORCENTAJE: % del subtotal (limitado a 100).
 * - Descuento MONTO_FIJO: monto en pesos, sin pasar del subtotal.
 * - IVA 16% solo si needsInvoice (se requiere factura); si no, es 0.
 */
export const computeOrderSummary = (args: {
  // Articulos parciales: useWatch puede devolver campos opcionales.
  items: Array<{
    quantity?: number | null;
    unitPricePesos?: number | null;
    unitPriceCents?: number | null;
  }>;
  discountType: DiscountType;
  discountValue: number; // porcentaje (0-100) o pesos, según discountType
  discountPercent?: number;
  depositPesos: number;
  needsInvoice: boolean;
}): OrderSummary => {
  const { items, discountType, discountValue, depositPesos, needsInvoice } =
    args;

  // Subtotal: cada línea es cantidad × costo unitario (en centavos).
  const subtotalCents = items.reduce((acc, it) => {
    // Si viene del formulario trae unitPricePesos; si viene de la API, unitPriceCents.
    const unitCents =
      it.unitPricePesos != null
        ? pesosToCents(it.unitPricePesos)
        : (it.unitPriceCents ?? 0);
    return acc + unitCents * (it.quantity ?? 0);
  }, 0);

  // Descuento según su tipo; nunca mayor que el subtotal.
  const discountCents =
    discountType === "PORCENTAJE"
      ? Math.round((subtotalCents * Math.min(discountValue, 100)) / 100)
      : discountType === "MONTO_FIJO"
        ? Math.min(pesosToCents(discountValue), subtotalCents)
        : 0;

  // IVA del 16% sobre (subtotal − descuento), solo cuando se factura.
  const base = subtotalCents - discountCents;
  const ivaCents = needsInvoice ? Math.round(base * 0.16) : 0;

  const totalCents = base + ivaCents;
  const depositCents = pesosToCents(depositPesos);
  // El saldo no baja de cero: un anticipo mayor que el total no genera saldo negativo.
  const balanceCents = Math.max(totalCents - depositCents, 0);

  return {
    subtotalCents,
    discountCents,
    ivaCents,
    totalCents,
    depositCents,
    balanceCents,
  };
};

/**
 * computeAlreadyPaidCents = calcularYaAportado
 * "Ya aportado" de un pedido: anticipo + abonos de crédito ya pagados.
 * El `Order` del backend (PublicOrder) NO expone los abonos de crédito por
 * separado, pero sí trae `totalCents` y `balanceCents`, y el saldo ya
 * descuenta todo lo pagado: total − saldo = anticipo + abonos. El `Math.max`
 * con el anticipo cubre el caso borde de un anticipo mayor que el total
 * (saldo en 0): lo aportado es al menos el anticipo. Este valor es el total
 * mínimo permitido al editar el pedido: el nuevo total no puede quedar por
 * debajo de lo que el cliente ya pagó.
 */
export const computeAlreadyPaidCents = (order: {
  totalCents: number;
  balanceCents: number;
  depositCents: number;
}): number =>
  Math.max(order.depositCents, order.totalCents - order.balanceCents, 0);
