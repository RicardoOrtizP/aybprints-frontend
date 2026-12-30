// RefundBreakdownLine = lineaDesgloseReembolsos: la línea chica bajo
// un monto neto, "Entró $5,000.00 · Reembolsos −$500.00". El bruto
// (lo que entró antes de devolver) se reconstruye sumando el neto más
// los reembolsos. SOLO se pinta si hubo reembolsos (refundCents > 0);
// sin reembolsos devuelve null y no ocupa espacio. Los montos se leen

import { formatMoney } from "../../../lib/format";
import { toSafeNumber } from "../normalize";

// con número seguro para que un campo ausente nunca dé NaN.
export function RefundBreakdownLine({
  netCents,
  refundCents,
  dataRefundLine,
  className = "",
}: {
  netCents: number;
  refundCents: number;
  dataRefundLine: string;
  className?: string;
}) {
  // safeRefundCents = reembolsosSeguros: en positivo o cero.
  const safeRefundCents = Math.max(0, toSafeNumber(refundCents));
  if (safeRefundCents <= 0) return null;
  // grossCents = brutoEnCentavos: neto + reembolsos = lo que entró.
  const grossCents = toSafeNumber(netCents) + safeRefundCents;
  return (
    <p data-refund-line={dataRefundLine} className={`text-xs ${className}`}>
      Entró {formatMoney(grossCents)} · Reembolsos −
      {formatMoney(safeRefundCents)}
    </p>
  );
}
