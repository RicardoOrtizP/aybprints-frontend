import { useState } from "react";
import { useUpdateOrder } from "../mutations";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_TYPE_LABELS,
  type Order,
  type UpdateOrderInput,
} from "../types";
import type { EditOrderFormValues, NewOrderFormValues } from "../schemas";
import type { OrderSummary } from "../lib/order-totals";
import { getApiErrorMessage, getApiFieldErrors } from "../../../lib/api-error";
import { DialogModal } from "../../../components/ui/DialogModal";
import { Button } from "@heroui/react";
import { EditOrderForm } from "./EditOrderForm";
import { formatDate, formatMoney, pesosToCents } from "../../../lib/format";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { useOrderUiStore } from "../store";

// buildUpdateOrderInput = construirDatosDeActualizacion
export const buildUpdateOrderInput = (
  values: EditOrderFormValues,
  summary: OrderSummary,
): UpdateOrderInput => ({
  items: values.items.map((it) => {
    const name = it.name.trim();
    return {
      // baseType = tipoBase: texto corto (máx. 80 en el backend del
      // workspace, 150 en dev-backend-taller): el nombre recortado a 80
      // pasa en ambos; el nombre completo sobrevive en `name`.
      baseType: name.slice(0, 80),
      name,
      description: it.description?.trim() || undefined,
      quantity: it.quantity,
      size: it.size?.trim() || undefined,
      material: it.material?.trim() || undefined,
      color: it.color?.trim() || undefined,
      //   technique: it.technique?.trim() || undefined,
      productId: it.productId || undefined,
      unitPriceCents: pesosToCents(it.unitPricePesos),
    };
  }),
  discountType: values.discountType,
  // Porcentaje solo si el descuento es PORCENTAJE; monto en centavos
  // (ya calculado en el resumen) solo si hay descuento.
  discountPercent:
    values.discountType === "PORCENTAJE" ? values.discountValue : undefined,
  discountCents:
    values.discountType !== "SIN_DESCUENTO" ? summary.discountCents : undefined,
  notes: values.notes?.trim() || undefined,
  expectedDeliveryDate: values.expectedDeliveryDate,
});

interface EditOrderModalProps {
  order: Order;
  onClose: () => void;
}
interface PendingReview {
  values: EditOrderFormValues;
  summary: OrderSummary;
}

export const EditOrderModal = ({ order, onClose }: EditOrderModalProps) => {
  const updateOrder = useUpdateOrder();

  // Paso 2: lo que se va a confirmar (null = sin confirmación abierta).
  const [pendingReview, setPendingReview] = useState<PendingReview | null>(
    null,
  );
  // Paso 3 (éxito): la orden que devolvió el POST (null = sin recibo).
  const [updatedOrder, setUpdatedOrder] = useState<Order | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // handleReview = alEnviarElFormulario: construye el input y guarda.
  // Al éxito cierra el modal; al error muestra el diálogo de error y el
  // formulario queda montado detrás con los valores intactos.
  // const handleReview = (values: EditOrderFormValues, summary: OrderSummary) => {
  //   const input = buildUpdateOrderInput(values, summary);
  //   updateOrder.mutate(
  //     { id: order.id, input },
  //     {
  //       onSuccess: () => onClose(),
  //       onError: (error) => {
  //         setErrorMessage(
  //           Object.values(getApiFieldErrors(error))[0] ??
  //             getApiErrorMessage(error),
  //         );
  //       },
  //     },
  //   );
  // };

  const handleReview = (values: EditOrderFormValues, summary: OrderSummary) => {
    setPendingReview({ values, summary });
  };

  const confirmUpdate = () => {
    if (!pendingReview) return;
    const input = buildUpdateOrderInput(
      pendingReview.values,
      pendingReview.summary,
    );
    updateOrder.mutate(
      { id: order.id, input },
      {
        onSuccess: (order) => {
          setPendingReview(null);
          setUpdatedOrder(order);
          setOrderSelected(null);
          setOrderAction("");
        },
        onError: (error) => {
          setPendingReview(null);
          setErrorMessage(
            Object.values(getApiFieldErrors(error))[0] ??
              getApiErrorMessage(error),
          );
        },
      },
    );
  };

  const reviewValues = pendingReview?.values ?? null;
  const reviewSummary = pendingReview?.summary ?? null;

  const setOrderAction = useOrderUiStore((s) => s.setOrderAction);
  const setOrderSelected = useOrderUiStore((s) => s.setOrderSelected);

  const closeAll = () => {
    setOrderAction("");
    setOrderSelected(null);
    setPendingReview(null);
    setUpdatedOrder(null);
    setErrorMessage(null);
  };
  return (
    <>
      <DialogModal
        isOpen
        onOpenChange={(open) => {
          if (!open) {
            closeAll();
            onClose();
          }
        }}
        title={`Editar pedido ${order.folio}`}
        description={``}
        size="lg"
        maxWidthClass="max-w-4xl!"
        isDismissable={!updateOrder.isPending && errorMessage === null}
      >
        <EditOrderForm
          order={order}
          onClose={() => {
            closeAll();
            onClose();
          }}
          onReview={handleReview}
        />
      </DialogModal>

      <ConfirmDialog
        isOpen={pendingReview !== null}
        onOpenChange={(open) => {
          if (!open) setPendingReview(null);
        }}
        title="¿Editar la orden?"
        description={
          reviewValues && reviewSummary ? (
            <span className="flex flex-col gap-1 text-left">
              <span>
                Cliente: <strong>{order.customer.name}</strong> (
                {order.customer.phone})
              </span>
              <span>
                {reviewValues.items.length} artículo
                {reviewValues.items.length === 1 ? "" : "s"} —{" "}
                {reviewValues.items
                  .map((it) => `${it.quantity} × ${it.name}`)
                  .join(", ")}
              </span>
              <span>
                Fecha de entrega:{" "}
                {formatDate(reviewValues.expectedDeliveryDate)}
              </span>
              <span>Subtotal: {formatMoney(reviewSummary.subtotalCents)}</span>
              <span>
                Descuento: − {formatMoney(reviewSummary.discountCents)}
              </span>
              <span>IVA 16%: {formatMoney(reviewSummary.ivaCents)}</span>
              <span>
                Total: <strong>{formatMoney(reviewSummary.totalCents)}</strong>
              </span>
              <span>Anticipo: {formatMoney(reviewSummary.depositCents)}</span>
              <span>Saldo: {formatMoney(reviewSummary.balanceCents)}</span>
              <span>
                Tipo de pago: {PAYMENT_TYPE_LABELS[order.paymentType]}
              </span>
            </span>
          ) : undefined
        }
        confirmLabel="Sí, editar orden"
        tone="primary"
        isConfirming={updateOrder.isPending}
        onConfirm={confirmUpdate}
      />

      {errorMessage !== null && (
        <DialogModal
          isOpen
          onOpenChange={(open) => {
            if (!open) setErrorMessage(null);
          }}
          title="No se pudo actualizar el pedido"
          description={errorMessage}
          footer={
            <Button variant="primary" onPress={() => setErrorMessage(null)}>
              Entendido
            </Button>
          }
        >
          <p className="text-sm text-muted">
            Revisa los datos y vuelve a intentarlo; el formulario quedó con los
            valores que escribiste.
          </p>
        </DialogModal>
      )}
    </>
  );
};
