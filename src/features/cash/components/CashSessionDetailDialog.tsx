import { Button, Chip } from "@heroui/react";
import { useCashSession } from "../queries";
import { formatDateTime, formatMoney } from "../../../lib/format";
import {
  CASH_CLOSING_LABELS,
  computeIncomeByMethod,
  paymentMethodLabel,
} from "../types";
import { Wallet } from "lucide-react";
import { DialogModal } from "../../../components/ui/DialogModal";
import { IncomeByMethodBreakdown } from "./IncomeByMethodBreakdown";
/**Color del chip según el método: efectivo es lo normal (default),
 * transferencia y deposito se distinguen para no mezclarlos con la gaveta, null (manual, viejo) cae en default: era efectivo fisico
 */
const methodChipColor = (
  method?: string | null,
): "default" | "accent" | "warning" => {
  if (method === "TRANSFERENCIA") return "accent";
  if (method === "DEPOSITO") return "warning";
  return "default";
};

export function CashSessionDetailDialog({
  isOpen,
  onOpenChange,
  sessionId,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  sessionId: string | null;
}) {
  const { data: session, isLoading, isError } = useCashSession(sessionId);
  const movements = session?.movements ?? [];
  const incomeByMethod = computeIncomeByMethod(movements);
  const incomeByMethodTotal =
    incomeByMethod.EFECTIVO +
    incomeByMethod.TRANSFERENCIA +
    incomeByMethod.DEPOSITO;

  return (
    <DialogModal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title="Detalle de la sesión"
      description={
        session ? `Abierta el ${formatDateTime(session.openedAt)}` : undefined
      }
      size="lg"
      footer={
        <Button variant="secondary" onPress={() => onOpenChange(false)}>
          Cerrar
        </Button>
      }
    >
      {isLoading && (
        <p className="py-6 text-center text-sm text-slate-500">
          Cargando sesión…
        </p>
      )}
      {isError && (
        <p className="py-6 text-center text-sm text-red-600">
          No se pudo cargar la sesión.
        </p>
      )}
      {session && (
        <div className="flex flex-col gap-4">
          {/* Resumen del arqueo. */}
          {/* Resumen del arqueo. */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">
                Apertura
              </p>
              <p className="font-semibold tabular-nums">
                {formatMoney(session.openingCents)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">
                Esperado
              </p>
              <p className="font-semibold tabular-nums">
                {formatMoney(session.expectedCents)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">
                Contado
              </p>
              <p className="font-semibold tabular-nums">
                {formatMoney(session.countedCents ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500">
                Diferencia
              </p>
              <p
                className={`font-semibold tabular-nums ${
                  (session.differenceCents ?? 0) > 0
                    ? "text-green-700 dark:text-green-400"
                    : (session.differenceCents ?? 0) < 0
                      ? "text-red-700 dark:text-red-400"
                      : ""
                }`}
              >
                {formatMoney(session.differenceCents ?? 0)}
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-500">
            Cierre:{" "}
            {session.closingType
              ? CASH_CLOSING_LABELS[session.closingType]
              : "—"}
            {session.closedAt ? ` · ${formatDateTime(session.closedAt)}` : ""}
          </p>

          {/* Desglose de los ingresos de esta sesión por método de pago. */}
          {incomeByMethodTotal > 0 && (
            <IncomeByMethodBreakdown incomeByMethod={incomeByMethod} />
          )}

          {/* Movimientos de la sesión, del más reciente al más antiguo. */}
          <div>
            <p className="mb-2 font-semibold">
              Movimientos ({movements.length})
            </p>
            {movements.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-slate-500">
                <Wallet size={16} /> Sin movimientos en esta sesión.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {movements.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between border-b border-slate-100 pb-2 text-sm last:border-0 dark:border-slate-800"
                  >
                    <div className="flex flex-col items-start gap-1">
                      <p className="font-medium">{m.concept}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDateTime(m.createdAt)}
                      </p>
                      {/* Método de pago: null (manual viejo) se muestra como Efectivo. */}
                      <Chip size="sm" color={methodChipColor(m.paymentMethod)}>
                        {paymentMethodLabel(m.paymentMethod)}
                      </Chip>
                    </div>
                    <span
                      className={
                        m.type === "INGRESO"
                          ? "font-semibold text-green-700 dark:text-green-400"
                          : "font-semibold text-red-700 dark:text-red-400"
                      }
                    >
                      {m.type === "INGRESO" ? "+" : "−"}{" "}
                      {formatMoney(m.amountCents)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DialogModal>
  );
}
