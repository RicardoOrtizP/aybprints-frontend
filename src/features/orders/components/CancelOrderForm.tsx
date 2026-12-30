import { useMemo } from "react";
import type { Order } from "../types";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { centsToPesos, formatMoney, pesosToCents } from "../../../lib/format";
import {
  getApiErrorMessage,
  getApiFieldErrors,
  showApiError,
  showApiSuccess,
  showApiWarning,
} from "../../../lib/api-error";
import { useCancelOrder } from "../queries";
import { FormCheckbox, FormField } from "../../../components/ui/FormField";
import { Button } from "@heroui/react";
import { buildCancelOrderSchema, type CancelOrderFormValues } from "../schemas";
import { PaymentMethodFields } from "./PaymentMethodFields";

export const CancelOrderForm = ({
  order,
  depositCents,
  paymentsCents,
  creditPaymentsCents,
  otherPaidCents,
  totalPaidCents,
  onClose,
  onSuccess,
}: {
  order: Order;
  depositCents: number;
  paymentsCents: number;
  creditPaymentsCents: number;
  otherPaidCents: number;
  totalPaidCents: number;
  onClose: () => void;
  onSuccess?: (order: Order) => void;
}) => {
  const cancelOrderMutation = useCancelOrder();
  const hasPaidMoney = totalPaidCents > 0;

  const schema = useMemo(
    () => buildCancelOrderSchema(totalPaidCents),
    [totalPaidCents],
  );
  const form = useForm<CancelOrderFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      withRefund: hasPaidMoney,
      // Monto sugerido = total pagado (editable, con tope en lo pagado).
      amountPesos: centsToPesos(totalPaidCents),
      method: "EFECTIVO",
      bankAccountId: null,
      reference: "",
    },
  });
  const method = useWatch({ control: form.control, name: "method" });
  const withRefund = useWatch({ control: form.control, name: "withRefund" });

  // onSubmit = alEnviar: cancela con devolución solo si hay dinero
  // pagado y la casilla está marcada; si no, cancela sin refund.
  const onSubmit = (values: CancelOrderFormValues) => {
    const refund =
      hasPaidMoney && values.withRefund
        ? {
            amountCents: pesosToCents(values.amountPesos),
            method: values.method,
            ...(values.method !== "EFECTIVO" && values.bankAccountId
              ? { bankAccountId: values.bankAccountId }
              : {}),
            ...(values.reference.trim()
              ? { reference: values.reference.trim() }
              : {}),
          }
        : undefined;
    cancelOrderMutation.mutate(
      { orderId: order.id, refund },
      {
        onSuccess: (result) => {
          showApiSuccess(
            "Orden cancelada",
            result.refund
              ? `${order.folio}: se devolvieron ${formatMoney(result.refund.amountCents)}.`
              : `${order.folio} quedó cancelada sin devolución.`,
          );
          if (result.cashSessionMissing) {
            showApiWarning(
              "No había caja abierta",
              "La cancelación y la devolución quedaron registradas, pero la salida de efectivo no entró a caja porque no hay una sesión abierta.",
            );
          }
          onSuccess?.(result.order);
          onClose();
        },
        onError: (error) => {
          const fieldErrors = getApiFieldErrors(error);
          let applied = false;
          for (const [field, message] of Object.entries(fieldErrors)) {
            if (field === "amountCents" || field === "refund.amountCents") {
              form.setError("amountPesos", { message });
              applied = true;
            } else if (
              field === "bankAccountId" ||
              field === "refund.bankAccountId" ||
              field === "method" ||
              field === "refund.method"
            ) {
              form.setError(
                field.replace("refund.", "") as "bankAccountId" | "method",
                {
                  message,
                },
              );
              applied = true;
            }
          }
          if (!applied) {
            showApiError(
              "No se pudo cancelar la orden",
              getApiErrorMessage(error),
            );
          }
        },
      },
    );
  };

  return (
    <form
      id="cancel-order-form"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-3"
    >
      {hasPaidMoney ? (
        <>
          {/* Desglose de lo pagado: anticipo + abonos (+ pagos de
              crédito) = total pagado. */}
          <div className="flex flex-col gap-1 rounded-lg border p-3 text-sm">
            <div className="flex justify-between">
              <span>Anticipo</span>
              <span>{formatMoney(depositCents)}</span>
            </div>
            <div className="flex justify-between">
              <span>Abonos</span>
              <span>{formatMoney(paymentsCents)}</span>
            </div>
            {creditPaymentsCents > 0 && (
              <div className="flex justify-between">
                <span>Abonos a crédito</span>
                <span>{formatMoney(creditPaymentsCents)}</span>
              </div>
            )}
            {otherPaidCents > 0 && (
              <div className="flex justify-between">
                <span>Otros pagos</span>
                <span>{formatMoney(otherPaidCents)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold">
              <span>Total pagado</span>
              <span>{formatMoney(totalPaidCents)}</span>
            </div>
          </div>

          <FormCheckbox
            control={form.control}
            name="withRefund"
            label="Devolver dinero al cliente"
            description="Puedes devolver todo lo pagado o solo una parte."
          />

          {withRefund && (
            <>
              <FormField
                control={form.control}
                name="amountPesos"
                label="Monto a devolver ($)"
                type="number"
                step={0.01}
                decimals={2}
                description={`Sugerido: todo lo pagado (${formatMoney(totalPaidCents)}). Máximo ese monto.`}
                isRequired
              />
              <PaymentMethodFields
                control={form.control}
                method={method}
                methodLabel="Método de devolución"
              />
            </>
          )}
        </>
      ) : (
        <p className="text-sm text-muted">
          Esta orden no tiene dinero pagado, así que se cancela sin devolución.
          El stock reservado se libera y la acción no se puede deshacer.
        </p>
      )}

      <div className="flex gap-2 justify-end mt-3">
        <Button
          variant="secondary"
          onPress={onClose}
          isDisabled={cancelOrderMutation.isPending}
        >
          Volver
        </Button>
        <Button
          variant="danger"
          type="submit"
          isPending={cancelOrderMutation.isPending}
        >
          Sí, cancelar orden
        </Button>
      </div>
    </form>
  );
};
