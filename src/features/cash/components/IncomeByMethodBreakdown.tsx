import { formatMoney } from "../../../lib/format";
import {
  CASH_PAYMENT_METHOD_LABELS,
  type CashPaymentMethod,
  type IncomeByMethod,
} from "../types";

const METHOD_ORDER: CashPaymentMethod[] = [
  "EFECTIVO",
  "TRANSFERENCIA",
  "DEPOSITO",
];

export function IncomeByMethodBreakdown({
  incomeByMethod,
}: {
  incomeByMethod: IncomeByMethod;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">Ingresos por método</p>
      <div className="grid grid-cols-3 gap-3">
        {METHOD_ORDER.map((method) => (
          <div
            key={method}
            className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50"
          >
            <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              {CASH_PAYMENT_METHOD_LABELS[method]}
            </p>
            <p className="font-semibold tabular-nums">
              {formatMoney(incomeByMethod[method])}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Solo ingresos. El esperado y la diferencia al cierre siguen siendo solo
        efectivo.
      </p>
    </div>
  );
}
