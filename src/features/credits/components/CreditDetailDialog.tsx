import {
  Banknote,
  CalendarDays,
  History,
  Landmark,
  MessageCircle,
} from "lucide-react";
import {
  CREDIT_PAYMENT_LABELS,
  // CreditPayment,
  type CreditPaymentMethod,
} from "../types";
import { useCredit } from "../queries";
import { useRegisterCreditPayment } from "../mutations";
import { useState } from "react";
import { creditPaymentSchema, type CreditPaymentFormValues } from "../schemas";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CreditIconBadge,
  creditPaidPercent,
  CreditProgressBar,
  CreditStatusChip,
} from "./CreditUi";
import { formatDateTime, formatMoney, pesosToCents } from "../../../lib/format";
import {
  getApiErrorMessage,
  getApiFieldErrors,
  showApiError,
  showApiSuccess,
  showApiWarning,
} from "../../../lib/api-error";
import { DialogModal } from "../../../components/ui/DialogModal";
import { Button } from "@heroui/react";
import { creditWhatsappUrl, formatLongDateEs } from "../credit-whatsapp";
import { FormField } from "../../../components/ui/FormField";
import { PaymentMethodFields } from "../../orders/components/PaymentMethodFields";
import { string } from "zod";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { ResultDialog } from "../../../components/ui/ResultDialog";

interface CreditDetailDialogProps {
  // creditId = id del crédito a mostrar.
  creditId: string;
  // onClose = alCerrar: cierra el diálogo (botón "Cerrar", X, backdrop o Esc).
  onClose: () => void;
}

// paymentMethodIcon = icono según método del abono: billete en efectivo,
// banco en transferencia/depósito (mismo criterio que la orden).
const paymentMethodIcon = (method: CreditPaymentMethod) =>
  method === "EFECTIVO"
    ? { icon: Banknote, tone: "green" as const }
    : { icon: Landmark, tone: "cyan" as const };

export const CreditDetailDialog = ({
  creditId,
  onClose,
}: CreditDetailDialogProps) => {
  const { data: credit, isLoading, isError } = useCredit(creditId);
  // El historial viene embebido en el detalle (credit.payments,
  // recientes primero), como lo manda GET /credits/:id.
  const payments = credit?.payments ?? [];
  const pay = useRegisterCreditPayment();
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  const [pendingValues, setPendingValues] =
    useState<CreditPaymentFormValues | null>(null);
  // result - resultado a mostrar (null = sin diálogo de resultado).
  const [result, setResult] = useState<{
    kind: "success" | "error";
    description: string;
  } | null>(null);

  const form = useForm<CreditPaymentFormValues>({
    resolver: zodResolver(creditPaymentSchema),
    defaultValues: { amountPesos: 0, method: "EFECTIVO", bankAccountId: null },
  });

  // method = método elegido ahora: en transferencia/depósito se pide
  // además la cuenta destino (PaymentMethodFields la muestra).
  const method = useWatch({ control: form.control, name: "method" });

  const percent = credit
    ? creditPaidPercent(credit.totalCents, credit.paidCents)
    : 0;
  const isSettled = !!credit && credit.remainingCents <= 0;

  // submitPayment = guardar abono: cualquier monto mayor a cero con
  // tope en el saldo; al éxito se limpia el formulario y se esconde
  // (el diálogo, el historial y el corte se actualizan solos con la
  // invalidación de la mutación).
  const submitPayment = (v: CreditPaymentFormValues) => {
    if (!credit) return;
    if (pesosToCents(v.amountPesos) > credit.remainingCents) {
      form.setError("amountPesos", {
        message: "El abono no puede ser mayor al saldo pendiente",
      });
      return;
    }
    setPendingValues(v);
  };

  // confirmPayment - confirmar abono, ahora si guarda y el resultado
  const confirmPayment = () => {
    if (!credit || !pendingValues) return;
    const v = pendingValues;
    pay.mutate(
      {
        id: credit.id,
        input: {
          amountCents: pesosToCents(v.amountPesos),
          method: v.method,
          // La cuenta destino solo viaja en transferencia/depósito
          // (en efectivo el backend la rechaza con 422).
          ...(v.method !== "EFECTIVO" && v.bankAccountId
            ? { bankAccountId: v.bankAccountId }
            : {}),
        },
      },
      {
        onSuccess: (result) => {
          setPendingValues(null);
          setResult({
            kind: "success",
            description:
              (result.remainingCents <= 0
                ? "El crédito quedó saldado."
                : `Nuevo saldo pendiente: ${formatMoney(result.remainingCents)}.`) +
              (result.cashSessionMissing
                ? " Ojo: no había caja abierta, así que el abono quedó registrado pero no entró a caja."
                : ""),
          });
          form.reset({
            amountPesos: 0,
            method: "EFECTIVO",
            bankAccountId: null,
          });
          setShowPaymentForm(false);
        },
        onError: (error) => {
          setPendingValues(null);
          // Errores por campo del backend (ej. monto mayor al saldo):
          // amountCents -> amountPesos; el formulario queda abierto
          // con los datos para corregir y reintentar.
          const fieldErrors = getApiFieldErrors(error);
          for (const [field, message] of Object.entries(fieldErrors)) {
            if (field === "amountCents") {
              form.setError("amountPesos", { message });
            } else if (field === "bankAccountId" || field === "method") {
              form.setError(field, { message });
            }
          }
          setResult({
            kind: "error",
            description: getApiErrorMessage(error),
          });
        },
      },
    );
  };

  return (
    <>
      <DialogModal
        isOpen
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        title={
          credit
            ? `Crédito de ${credit.customerName ?? "cliente"}`
            : "Detalle del crédito"
        }
        description={
          credit
            ? `${credit.customerPhone ?? ""}${credit.orderFolio ? ` • Pedido ${credit.orderFolio}` : ""} • Plazo de ${credit.weeks} semanas`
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
            {/* Estatus + vencimiento único. */}
            <div className="flex flex-wrap items-center gap-3">
              <CreditStatusChip credit={credit} />
              <span className="flex items-center gap-2.5">
                <CreditIconBadge
                  icon={CalendarDays}
                  tone={credit.isOverdue ? "red" : "amber"}
                />
                <span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    {credit.isOverdue ? "Venció el" : "Vencimiento"}
                  </span>
                  <span className="font-semibold">
                    {formatLongDateEs(credit.dueDate)}
                  </span>
                </span>
              </span>
            </div>

            {/* Totales: total, abonado y saldo, con barra de avance. */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted">Crédito total</p>
                <p className="font-semibold">
                  {formatMoney(credit.totalCents)}
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted">Abonado</p>
                <p className="font-semibold text-green-700 dark:text-green-400">
                  {formatMoney(credit.paidCents)}
                </p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted">Saldo pendiente</p>
                <p
                  className={`font-semibold ${
                    credit.isOverdue
                      ? "text-rose-700 dark:text-rose-300"
                      : "text-amber-700 dark:text-amber-400"
                  }`}
                >
                  {formatMoney(credit.remainingCents)}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <CreditProgressBar
                totalCents={credit.totalCents}
                paidCents={credit.paidCents}
                isOverdue={credit.isOverdue}
                label={`Avance del crédito: ${percent}% abonado`}
              />
              <p className="text-xs text-muted">
                {isSettled
                  ? "Crédito saldado. No hay saldo pendiente."
                  : `${percent}% abonado. El cliente puede abonar cuando quiera, lo que quiera, hasta saldar.`}
              </p>
            </div>

            {/* Acciones: abono (se despliega aquí mismo) y WhatsApp. */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                onPress={() => setShowPaymentForm(true)}
                isDisabled={isSettled}
              >
                Registrar abono
              </Button>
              {!isSettled && (
                <a
                  href={creditWhatsappUrl(credit)}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-bold ${
                    credit.isOverdue
                      ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                      : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  }`}
                >
                  <MessageCircle size={16} />
                  {credit.isOverdue
                    ? "Avisar vencido por WhatsApp"
                    : "Enviar estado por WhatsApp"}
                </a>
              )}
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
                  <strong>{formatMoney(credit.remainingCents)}</strong>. Puedes
                  abonar cualquier monto hasta saldar; ya no hay parcialidades
                  semanales.
                </p>
                <FormField
                  control={form.control}
                  name="amountPesos"
                  label="Monto del abono ($)"
                  type="number"
                  step={0.01}
                  decimals={2}
                  description={`Máximo ${formatMoney(credit.remainingCents)} (el saldo).`}
                  isRequired
                />
                {/* Método + cuenta destino condicional (sin referencia:
                  el DTO de pago de crédito no la acepta). */}
                <PaymentMethodFields
                  control={form.control}
                  method={method}
                  showReference={false}
                />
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
                      form.reset({
                        amountPesos: 0,
                        method: "EFECTIVO",
                        bankAccountId: null,
                      });
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            )}

            {/* Historial de abonos: recientes primero, como los manda el backend. */}
            <div className="flex flex-col gap-2">
              <span className="flex items-center gap-2 font-semibold">
                <CreditIconBadge icon={History} tone="violet" size="sm" />
                Historial de abonos
              </span>
              {payments.length === 0 && (
                <p className="text-sm text-muted">
                  Todavía no hay abonos registrados.
                </p>
              )}
              {payments.map((payment) => {
                const { icon, tone } = paymentMethodIcon(payment.method);
                return (
                  <div
                    key={payment.id}
                    className="flex flex-wrap items-center gap-3 rounded-lg border bg-white border-slate-200 p-3 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <CreditIconBadge icon={icon} tone={tone} />
                    <div className="min-w-0">
                      <p className="font-medium">
                        {CREDIT_PAYMENT_LABELS[payment.method]}
                        {payment.bankAccountLabel
                          ? ` · ${payment.bankAccountLabel}`
                          : ""}
                      </p>
                      <p className="text-xs text-muted">
                        {formatDateTime(payment.createdAt)}
                      </p>
                    </div>
                    <p className="ml-auto font-semibold text-green-700 dark:text-green-400">
                      +{formatMoney(payment.amountCents)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </DialogModal>
      {/* Confirmación antes de guardar el abono */}
      <ConfirmDialog
        isOpen={pendingValues !== null}
        onOpenChange={(open) => {
          if (!open && !pay.isPending) setPendingValues(null);
        }}
        title="¿Registrar este abono?"
        description={
          pendingValues && credit ? (
            <>
              Abono de{" "}
              <strong>
                {formatMoney(pesosToCents(pendingValues.amountPesos))}
              </strong>{" "}
              en {CREDIT_PAYMENT_LABELS[pendingValues.method]} al crédito de{" "}
              {credit.customerName ?? "cliente"}. Saldo después del abono:{" "}
              <strong>
                {formatMoney(
                  credit.remainingCents -
                    pesosToCents(pendingValues.amountPesos),
                )}
              </strong>
              .
            </>
          ) : undefined
        }
        confirmLabel="Sí, registrar"
        cancelLabel="Volver"
        tone="primary"
        isConfirming={pay.isPending}
        onConfirm={confirmPayment}
      />
      {/* Resultado: éxito o error, en diálogo (ya sin toasts). */}
      <ResultDialog
        isOpen={result !== null}
        onOpenChange={(open) => {
          if (!open) setResult(null);
        }}
        kind={result?.kind ?? "success"}
        title={
          result?.kind === "error"
            ? "No se pudo registrar el abono"
            : "¡Abono registrado!"
        }
        description={result?.description}
        onConfirm={() => setResult(null)}
      />
    </>
  );
};
