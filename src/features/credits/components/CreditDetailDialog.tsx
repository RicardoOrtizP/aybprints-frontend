// ---------------------------------------------------------------------------
// CreditDetailDialog = Diálogo del Detalle del Crédito.
// Muestra en un modal (NO navega a otra página): totales del crédito,
// plan de cobro semanal (las parcialidades del backend; si no hay,
// el plan sugerido con buildWeeklyPlan) y el registro de abonos en una
// sección dentro del mismo diálogo (sin modal anidado: el abono se
// despliega aquí mismo con "Registrar abono").
// Se abre desde la lista de créditos (tarjetas y tabla) con el id del
// crédito; el padre lo monta solo cuando hay uno elegido.
// ---------------------------------------------------------------------------

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Chip } from "@heroui/react";
import { Lock, MessageCircle } from "lucide-react";
import { DialogModal } from "../../../components/ui/DialogModal";
import { FormField, FormSelect } from "../../../components/ui/FormField";
import {
  centsToPesos,
  formatDate,
  formatMoney,
  pesosToCents,
} from "../../../lib/format";
import { useCredit, useCreditInstallments } from "../queries";
import { useRegisterCreditPayment } from "../mutations";
import { creditPaymentSchema, type CreditPaymentFormValues } from "../schemas";
import {
  buildWeeklyPlan,
  CREDIT_PAYMENT_LABELS,
  creditReminderText,
  INSTALLMENT_STATUS_LABELS,
  type Installment,
} from "../types";

interface CreditDetailDialogProps {
  // creditId = id del crédito a mostrar.
  creditId: string;
  // onClose = alCerrar: cierra el diálogo (botón "Cerrar", X, backdrop o Esc).
  onClose: () => void;
}

export const CreditDetailDialog = ({
  creditId,
  onClose,
}: CreditDetailDialogProps) => {
  const { data: credit, isLoading, isError } = useCredit(creditId);
  const installmentsQuery = useCreditInstallments(creditId);
  const pay = useRegisterCreditPayment();
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  const form = useForm<CreditPaymentFormValues>({
    resolver: zodResolver(creditPaymentSchema),
    defaultValues: { amountPesos: 0, method: "EFECTIVO" },
  });

  // Plan semanal: el del backend si existe; si no, se calcula del pendiente
  // con las semanas que se fijaron al crear la orden.
  const plan: Installment[] = useMemo(() => {
    if (installmentsQuery.data && installmentsQuery.data.length > 0)
      return [...installmentsQuery.data].sort((a, b) => a.number - b.number);
    //   return installmentsQuery.data;
    if (!credit) return [];
    return buildWeeklyPlan(credit.pendingCents, credit.weeks ?? 4);
  }, [installmentsQuery.data, credit]);

  // nextPending = próxima semana pendiente: la primera PENDIENTE por
  // número. El abono SIEMPRE va a ella; las PAGADA están bloqueadas y no
  // se les vuelve a asignar nada (el backend las salta al repartir).
  const nextPending = useMemo(
    () =>
      [...plan]
        .sort((a, b) => a.number - b.number)
        .find((i) => i.status !== "PAGADA"),
    [plan],
  );

  // openPaymentForm = abrir el formulario de abono con el monto ya
  // prellenado: lo que resta de la próxima semana pendiente (si esa semana
  // ya tiene un abono parcial, solo el resto).
  const openPaymentForm = () => {
    if (nextPending) {
      form.setValue(
        "amountPesos",
        centsToPesos(nextPending.amountCents - nextPending.paidCents),
      );
    }
    setShowPaymentForm(true);
  };

  const weeklyAmount = plan.length > 0 ? plan[0].amountCents : 0;
  const pct =
    credit && credit.totalCents > 0
      ? Math.round((credit.paidCents / credit.totalCents) * 100)
      : 0;
  const reminderUrl = credit
    ? `https://wa.me/${credit.customerPhone.replace(/\D/g, "")}?text=${encodeURIComponent(
        creditReminderText(credit, weeklyAmount),
      )}`
    : "";

  // submitPayment = guardar abono: el monto no puede pasar el pendiente;
  // al éxito se limpia el formulario y se esconde (el diálogo se actualiza
  // solo con la invalidación de la mutación).
  const submitPayment = (v: CreditPaymentFormValues) => {
    if (!credit) return;
    if (pesosToCents(v.amountPesos) > credit.pendingCents) {
      form.setError("amountPesos", {
        message: "El abono no puede ser mayor al saldo pendiente",
      });
      return;
    }
    pay.mutate(
      {
        id: credit.id,
        input: { amountCents: pesosToCents(v.amountPesos), method: v.method },
      },
      {
        onSuccess: () => {
          form.reset({ amountPesos: 0, method: "EFECTIVO" });
          setShowPaymentForm(false);
        },
      },
    );
  };

  return (
    <DialogModal
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={
        credit ? `Crédito de ${credit.customerName}` : "Detalle del crédito"
      }
      description={
        credit
          ? `${credit.customerPhone}${credit.folio ? ` • Pedido ${credit.folio}` : ""} • ${pct}% pagado • Próximo cobro: ${formatDate(credit.nextDueDate)}`
          : undefined
      }
      size="lg"
      maxWidthClass="max-w-4xl!"
      footer={
        <Button variant="secondary" onPress={onClose}>
          Cerrar
        </Button>
      }
    >
      {isLoading && <p className="text-sm text-muted">Cargando crédito...</p>}
      {isError && (
        <p className="text-sm text-red-600">No se pudo cargar el crédito.</p>
      )}
      {credit && (
        <div className="flex flex-col gap-4 text-sm">
          {/* Vencido + totales. */}
          {credit.overdue && (
            <span className="w-fit rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
              VENCIDO
            </span>
          )}
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted">Crédito total</p>
              <p className="font-semibold">{formatMoney(credit.totalCents)}</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted">Saldado</p>
              <p className="font-semibold text-green-700 dark:text-green-400">
                {formatMoney(credit.paidCents)}
              </p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted">Pendiente</p>
              <p className="font-semibold text-amber-700 dark:text-amber-400">
                {formatMoney(credit.pendingCents)}
              </p>
            </div>
          </div>

          {/* Acciones: abono (se despliega aquí mismo) y WhatsApp. */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              onPress={openPaymentForm}
              isDisabled={credit.pendingCents <= 0}
            >
              Registrar abono
            </Button>
            <Button
              variant="secondary"
              onPress={() => window.open(reminderUrl, "_blank")}
            >
              <MessageCircle size={16} /> Recordar cobro por WhatsApp
            </Button>
          </div>

          {/* Formulario de abono (sección dentro del diálogo, sin modal anidado). */}
          {showPaymentForm && (
            <form
              id="credit-payment-form"
              noValidate
              onSubmit={form.handleSubmit(submitPayment)}
              className="flex flex-col gap-3 rounded-lg border p-3"
            >
              <p className="text-sm text-muted">
                Saldo pendiente:{" "}
                <strong>{formatMoney(credit.pendingCents)}</strong>
              </p>
              {/* A qué semana va este abono: siempre la próxima pendiente. */}
              {nextPending && (
                <p className="rounded-lg border border-blue-300 bg-blue-50 p-3 text-sm text-blue-800">
                  Este abono se aplicará a la{" "}
                  <strong>Semana {nextPending.number}</strong>
                  {nextPending.status === "VENCIDA" ? " (vencida)" : ""} —
                  restan{" "}
                  <strong>
                    {formatMoney(
                      nextPending.amountCents - nextPending.paidCents,
                    )}
                  </strong>
                  ,
                  {nextPending.status === "VENCIDA"
                    ? ` venció el ${formatDate(nextPending.dueDate)}`
                    : ` vence ${formatDate(nextPending.dueDate)}`}
                  .
                </p>
              )}
              <p className="text-xs text-muted">
                Las semanas pagadas están bloqueadas: el abono siempre va a la
                próxima semana pendiente.
              </p>
              <FormField
                control={form.control}
                name="amountPesos"
                label="Monto del abono ($)"
                type="number"
                step={0.01}
                decimals={2}
                isRequired
              />
              <FormSelect
                control={form.control}
                name="method"
                label="Método de pago"
                options={Object.entries(CREDIT_PAYMENT_LABELS).map(
                  ([value, label]) => ({
                    value,
                    label,
                  }),
                )}
                isRequired
              />
              {pay.isError && (
                <p className="text-sm text-red-600">
                  No se pudo registrar el abono.
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  variant="primary"
                  type="submit"
                  isPending={pay.isPending}
                >
                  Guardar abono
                </Button>
                <Button
                  variant="ghost"
                  onPress={() => {
                    setShowPaymentForm(false);
                    form.reset({ amountPesos: 0, method: "EFECTIVO" });
                  }}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          )}

          {/* Plan de cobro semanal: las semanas se fijaron al crear la orden
              (ya no se cambian aquí: el Select de semanas solo movía el plan
              sugerido y daba a entender que el plan se podía cambiar). */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">Plan de cobro semanal</span>
              <span className="text-sm text-muted">
                Plan a {credit.weeks ?? plan.length} semanas
              </span>
            </div>
            <p className="text-sm text-muted">
              El saldo pendiente se divide en {credit.weeks ?? plan.length}{" "}
              pagos semanales de <strong>{formatMoney(weeklyAmount)}</strong>{" "}
              (la última semana ajusta el resto). Cada pago vence el sábado.
            </p>
            {plan.length === 0 ? (
              <p className="text-sm text-green-700 dark:text-green-400">
                Crédito saldado. No hay pagos pendientes.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {plan.map((inst) => (
                  <div
                    key={inst.number}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 ${
                      inst.status === "VENCIDA"
                        ? "border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950"
                        : inst.status === "PAGADA"
                          ? "border-green-300 bg-green-50 dark:border-green-900 dark:bg-green-950"
                          : "border-slate-200 dark:border-zinc-600 dark:bg-zinc-900"
                    }`}
                  >
                    <div>
                      <p className="font-medium">Semana {inst.number}</p>
                      <p className="text-xs text-muted">
                        Vence: {formatDate(inst.dueDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        {formatMoney(inst.amountCents)}
                      </p>
                      {inst.paidCents > 0 && (
                        <p className="text-xs text-green-700 dark:text-green-400">
                          Pagado: {formatMoney(inst.paidCents)}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Semana pagada = bloqueada: ya no recibe abonos. */}
                      {inst.status === "PAGADA" && (
                        <span className="flex items-center gap-1 text-xs text-green-700 dark:text-green-400">
                          <Lock size={14} /> Bloqueada
                        </span>
                      )}
                      <Chip
                        color={
                          inst.status === "PAGADA"
                            ? "success"
                            : inst.status === "VENCIDA"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {INSTALLMENT_STATUS_LABELS[inst.status]}
                      </Chip>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DialogModal>
  );
};
