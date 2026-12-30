import { useMemo } from "react";
import { useRegisterOrderPayment } from "../queries";
import {
  buildRegisterPaymentSchema,
  type RegisterPaymentFormValues,
} from "../schemas";
import type { Order } from "../types";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { formatMoney, pesosToCents } from "../../../lib/format";
import {
  getApiErrorMessage,
  getApiFieldErrors,
  showApiError,
  showApiSuccess,
  showApiWarning,
} from "../../../lib/api-error";
import { DialogModal } from "../../../components/ui/DialogModal";
import { PaymentMethodFields } from "./PaymentMethodFields";
import { FormField } from "../../../components/ui/FormField";

interface RegisterPaymentDialogProps {
  order: Order; // order = orden a la que se abona (con su saldo actual).
  onClose: () => void; // onClose = alCerrar: cierra el diálogo sin registrar nada.
  onSuccess?: (order: Order) => void; // onSuccess = alRegistrar: la orden ya con el saldo actualizado.
}

export const RegisterPaymentDialog = ({
  order,
  onClose,
  onSuccess,
}: RegisterPaymentDialogProps) => {
  const registerPayment = useRegisterOrderPayment();

  // El esquema lleva el tope = saldo de ESTA orden.
  const schema = useMemo(
    () => buildRegisterPaymentSchema(order.balanceCents),
    [order.balanceCents],
  );
  const form = useForm<RegisterPaymentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      amountPesos: 0,
      method: "EFECTIVO",
      bankAccountId: null,
      reference: "",
    },
  });
  // method = método elegido ahora: decide si se pide la cuenta destino.
  const method = useWatch({ control: form.control, name: "method" });

  // paidCents = lo ya pagado (total - saldo): anticipo + abonos previos.
  const paidCents = order.totalCents - order.balanceCents;

  // onSubmit = alEnviar: manda el abono; la cuenta destino solo viaja en
  // transferencia/depósito (en efectivo el backend la rechaza con 422).
  const onSubmit = (values: RegisterPaymentFormValues) => {
    registerPayment.mutate(
      {
        orderId: order.id,
        input: {
          amountCents: pesosToCents(values.amountPesos),
          method: values.method,
          ...(values.method !== "EFECTIVO" && values.bankAccountId
            ? { bankAccountId: values.bankAccountId }
            : {}),
          ...(values.reference.trim()
            ? { reference: values.reference.trim() }
            : {}),
        },
      },
      {
        onSuccess: (result) => {
          showApiSuccess(
            "Abono registrado",
            `${order.folio}: nuevo saldo ${formatMoney(result.order.balanceCents)}.`,
          );
          if (result.cashSessionMissing) {
            showApiWarning(
              "No había caja abierta",
              "El abono quedó registrado, pero no entró a caja porque no hay una sesión abierta. Ábrela y regístralo manualmente si hace falta.",
            );
          }
          onSuccess?.(result.order);
          onClose();
        },
        onError: (error) => {
          // Errores por campo del backend (ej. monto mayor al saldo):
          // amountCents -> amountPesos; el resto, toast con el mensaje.
          const fieldErrors = getApiFieldErrors(error);
          let applied = false;
          for (const [field, message] of Object.entries(fieldErrors)) {
            if (field === "amountCents") {
              form.setError("amountPesos", { message });
              applied = true;
            } else if (
              field === "bankAccountId" ||
              field === "method" ||
              field === "reference"
            ) {
              form.setError(field, { message });
              applied = true;
            }
          }
          if (!applied) {
            showApiError(
              "No se pudo registrar el abono",
              getApiErrorMessage(error),
            );
          }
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
      title={`Registrar abono — ${order.folio}`}
      description={`${order.customer.name} • El abono baja el saldo de la orden.`}
      formId="register-payment-form"
      confirmLabel="Guardar abono"
      isConfirming={registerPayment.isPending}
    >
      <form
        id="register-payment-form"
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-3"
      >
        {/* Resumen: total, pagado y saldo antes del abono. */}
        <div className="grid grid-cols-3 gap-2 text-sm">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted">Total</p>
            <p className="font-semibold">{formatMoney(order.totalCents)}</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted">Pagado</p>
            <p className="font-semibold text-green-700 dark:text-green-400">
              {formatMoney(paidCents)}
            </p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted">Saldo</p>
            <p className="font-semibold text-amber-700 dark:text-amber-400">
              {formatMoney(order.balanceCents)}
            </p>
          </div>
        </div>

        <FormField
          control={form.control}
          name="amountPesos"
          label="Monto del abono ($)"
          type="number"
          step={0.01}
          decimals={2}
          description={`Máximo ${formatMoney(order.balanceCents)} (el saldo).`}
          isRequired
        />
        <PaymentMethodFields control={form.control} method={method} />
      </form>
    </DialogModal>
  );
};
