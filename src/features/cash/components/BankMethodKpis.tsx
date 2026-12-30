import { ArrowRightLeft, Landmark } from "lucide-react";
import type { ReactNode } from "react";
import {
  computeNetByBankAccount,
  computeNetByMethod,
  countMovementsByTab,
  type CashMovement,
} from "../types";
import { formatMoney } from "../../../lib/format";

type BankMethod = "TRANSFERENCIA" | "DEPOSITO";

// Texto e icono de cada tarjeta. El vacío tambien se por método:
// Sin transferencias en esta sessión
const METHOD_CARD: Record<
  BankMethod,
  { label: string; emptyText: string; icon: ReactNode }
> = {
  TRANSFERENCIA: {
    label: "Transferencias",
    emptyText: "Sin transferencias en esta sesión",
    icon: <ArrowRightLeft size={20} />,
  },
  DEPOSITO: {
    label: "Depósitos",
    emptyText: "Sin depósitos en esta sesión",
    icon: <Landmark size={20} />,
  },
};

// BankMethodCard = tarjetaDeMétodoDeBanco: una tarjeta (transferencias
// o depósitos) con su neto de la sesión y, si hay movimientos, el
// desglose neto por cuenta destino.
function BankMethodCard({
  method,
  movements,
}: {
  method: BankMethod;
  movements: CashMovement[];
}) {
  const card = METHOD_CARD[method];
  // netCents = netoDelMétodo: ingresos − gastos de este método.
  const netCents = computeNetByMethod(movements)[method];
  // accounts = cuentasDestino: neto por cuenta, de mayor a menor.
  const accounts = computeNetByBankAccount(movements, method);
  const movementsCount = countMovementsByTab(movements)[method];

  return (
    <div className="border border-slate-200 dark:border-zinc-900 bg-white dark:bg-zinc-900 rounded-xl p-2">
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              {card.label}
            </span>
            <span
              className={`text-2xl font-bold tabular-nums ${
                netCents < 0
                  ? "text-red-700 dark:text-red-400"
                  : "text-slate-900 dark:text-slate-100"
              }`}
            >
              {formatMoney(netCents)}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Neto de la sesión (ingresos − gastos). Dinero en banco, no está en
              la gaveta.
            </span>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {card.icon}
          </span>
        </div>

        {movementsCount === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {card.emptyText}
          </p>
        ) : (
          // Desglose neto por cuenta destino: a qué cuenta entró (o de
          // qué cuenta salió) el dinero de este método.
          <div className="flex flex-col gap-1 border-t border-slate-100 pt-2 dark:border-slate-800">
            {accounts.map((account) => (
              <div
                key={`${account.method}|${account.bankAccountLabel}`}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className="min-w-0 truncate text-slate-600 dark:text-slate-300">
                  {account.bankAccountLabel}
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {" "}
                    · {account.movementsCount}{" "}
                    {account.movementsCount === 1
                      ? "movimiento"
                      : "movimientos"}
                  </span>
                </span>
                <span
                  className={`shrink-0 font-semibold tabular-nums ${
                    account.netCents < 0
                      ? "text-red-700 dark:text-red-400"
                      : "text-slate-900 dark:text-slate-100"
                  }`}
                >
                  {formatMoney(account.netCents)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// BankMethodKpis = tarjetasDeBancoPorMétodo: las dos tarjetas juntas.
// Se monta en la página de Caja junto a los KPIs de efectivo:
//   <BankMethodKpis movements={session.movements ?? []} />
export function BankMethodKpis({ movements }: { movements: CashMovement[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <BankMethodCard method="TRANSFERENCIA" movements={movements} />
      <BankMethodCard method="DEPOSITO" movements={movements} />
    </div>
  );
}
