import { useState } from "react";
import { useUpdateOrder } from "../mutations";
import {
  ORDER_STATUS_LABELS,
  type Order,
  type UpdateOrderInput,
} from "../types";
import type { EditOrderFormValues } from "../schemas";
import type { OrderSummary } from "../lib/order-totals";
import { getApiErrorMessage, getApiFieldErrors } from "../../../lib/api-error";
import { DialogModal } from "../../../components/ui/DialogModal";
import { Button } from "@heroui/react";
import { EditOrderForm } from "./EditOrderForm";
import { pesosToCents } from "../../../lib/format";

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

export const EditOrderModal = ({ order, onClose }: EditOrderModalProps) => {
  const updateOrder = useUpdateOrder();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // handleReview = alEnviarElFormulario: construye el input y guarda.
  // Al éxito cierra el modal; al error muestra el diálogo de error y el
  // formulario queda montado detrás con los valores intactos.
  const handleReview = (values: EditOrderFormValues, summary: OrderSummary) => {
    const input = buildUpdateOrderInput(values, summary);
    updateOrder.mutate(
      { id: order.id, input },
      {
        onSuccess: () => onClose(),
        onError: (error) => {
          setErrorMessage(
            Object.values(getApiFieldErrors(error))[0] ??
              getApiErrorMessage(error),
          );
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
        title={`Editar pedido ${order.folio}`}
        description={``}
        size="lg"
        maxWidthClass="max-w-4xl!"
        isDismissable={!updateOrder.isPending && errorMessage === null}
      >
        <EditOrderForm
          order={order}
          onClose={onClose}
          onReview={handleReview}
        />
      </DialogModal>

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
