import { Card } from "@heroui/react";
import { formatMoney } from "../../../lib/format";
import type { OrderSummary } from "../lib/order-totals";

export const OrderSummaryCard = ({
  summary,
  needsInvoice,
}: {
  summary: OrderSummary; // resumen calculado (centavos)
  needsInvoice: boolean; // ¿se factura? (explica por qué el IVA es 0 o no)
}) => (
  <div className="shadow-sm dark:bg-zinc-900/50 rounded-xl">
    <div className="px-6 pt-5 font-semibold">Resumen</div>
    <div className="flex flex-col gap-1 px-6 pb-6 text-sm">
      <div className="flex justify-between">
        <span>Subtotal</span>
        <span>{formatMoney(summary.subtotalCents)}</span>
      </div>
      <div className="flex justify-between">
        <span>Descuento</span>
        <span className="text-red-600">
          − {formatMoney(summary.discountCents)}
        </span>
      </div>
      <div className="flex justify-between">
        <span>IVA 16% {needsInvoice ? "" : "(solo si se factura)"}</span>
        <span>{formatMoney(summary.ivaCents)}</span>
      </div>
      <div className="flex justify-between border-t pt-2 text-base font-bold">
        <span>Total general</span>
        <span>{formatMoney(summary.totalCents)}</span>
      </div>
      <div className="flex justify-between">
        <span>Anticipo</span>
        <span>{formatMoney(summary.depositCents)}</span>
      </div>
      <div className="flex justify-between font-semibold">
        <span>Saldo</span>
        <span>{formatMoney(summary.balanceCents)}</span>
      </div>
    </div>
  </div>
);
