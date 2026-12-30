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
import {
  getApiErrorMessage,
  getApiFieldErrors,
  showApiSuccess,
} from "../../../lib/api-error";
import { DialogModal } from "../../../components/ui/DialogModal";
import { Button } from "@heroui/react";
import { EditOrderForm } from "./EditOrderForm";
import {
  formatDate,
  formatDateOnly,
  formatMoney,
  pesosToCents,
} from "../../../lib/format";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { useOrderUiStore } from "../store";
import { buildUpdateOrderInput } from "../lib/build-update-order.input";
import { useOrder } from "../queries";
import { Loader } from "../../../components/ui/PageLoader";
import { showStockShortagesWarning } from "../../notifications/stock-shortage-toast";

interface EditOrderModalProps {
  orderId: string;
  onClose: () => void;
}
interface PendingReview {
  values: EditOrderFormValues;
  summary: OrderSummary;
}

export const EditOrderModal = ({ orderId, onClose }: EditOrderModalProps) => {
  const updateOrder = useUpdateOrder();

  const { data: order, isPending, isError, refetch } = useOrder(orderId);

  // Paso 2: lo que se va a confirmar (null = sin confirmación abierta).
  const [pendingReview, setPendingReview] = useState<PendingReview | null>(
    null,
  );
  // Paso 3 (éxito): la orden que devolvió el POST (null = sin recibo).
  const [updatedOrder, setUpdatedOrder] = useState<Order | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleReview = (values: EditOrderFormValues, summary: OrderSummary) => {
    setPendingReview({ values, summary });
  };

  const confirmUpdate = () => {
    if (!pendingReview || !order) return;
    const input = buildUpdateOrderInput(
      pendingReview.values,
      pendingReview.summary,
    );
    updateOrder.mutate(
      { id: order.id, input },
      {
        onSuccess: (order) => {
          showStockShortagesWarning(order.stockShortages, order.folio);
          showApiSuccess(
            "Pedido modificado",
            `Pedido ${order.folio} modificado exitosamente.`,
          );
          onClose();
          // setPendingReview(null);
          // setUpdatedOrder(order);
          // setOrderSelected(null);
          // setOrderAction("");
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
        title={order ? `Editar pedido ${order.folio}` : "Editar pedido"}
        description={``}
        size="lg"
        maxWidthClass="max-w-4xl!"
        isDismissable={!updateOrder.isPending && errorMessage === null}
      >
        {isPending && (
          <Loader
            title="Cargando pedido..."
            description="Trayendo sus artículos y su configuración."
          />
        )}
        {isError && (
          <div className="flex flex-col items-start gap-3 py-6">
            <p className="text-sm text-danger">
              No se pudo cargar el pedido. Revisa tu conexión e inténtalo de
              nuevo.
            </p>
            <div className="flex gap-2">
              <Button variant="primary" onPress={() => refetch()}>
                Reintentar
              </Button>
              <Button
                variant="secondary"
                onPress={() => {
                  closeAll();
                  onClose();
                }}
              >
                Cerrar
              </Button>
            </div>
          </div>
        )}
        {order && (
          <EditOrderForm
            order={order}
            onClose={() => {
              closeAll();
              onClose();
            }}
            onReview={handleReview}
          />
        )}
      </DialogModal>

      <ConfirmDialog
        isOpen={pendingReview !== null && order !== undefined}
        onOpenChange={(open) => {
          if (!open) setPendingReview(null);
        }}
        title="¿Editar la orden?"
        description={
          reviewValues && reviewSummary && order ? (
            <span className="flex flex-col gap-2 text-left">
              <span>
                Folio <strong>{order.folio}</strong> ·{" "}
                {ORDER_STATUS_LABELS[order.status]}
                <br />
                Cliente: <strong>{order.customer.name}</strong> (
                {order.customer.phone})
                <br />
                Fecha de entrega:{" "}
                <strong>
                  {formatDateOnly(reviewValues.expectedDeliveryDate)}
                </strong>
                <br />
                Tipo de pago: {PAYMENT_TYPE_LABELS[order.paymentType]}
              </span>

              <span className="border-t pt-2">
                <strong>Artículos ({reviewValues.items.length})</strong>
                {reviewValues.items.map((it, index) => (
                  <span key={index} className="block">
                    {it.quantity} × {it.name}
                    {it.size ? ` · ${it.size}` : ""}
                    {it.material ? ` · ${it.material}` : ""}
                    {it.color ? ` · ${it.color}` : ""} —{" "}
                    {formatMoney(Math.round(it.unitPricePesos * 100))} c/u
                  </span>
                ))}
              </span>

              <span className="border-t pt-2">
                Subtotal: {formatMoney(reviewSummary.subtotalCents)}
                <br />
                Descuento: − {formatMoney(reviewSummary.discountCents)}
                <br />
                IVA 16%: {formatMoney(reviewSummary.ivaCents)}
                <br />
                Total: <strong>{formatMoney(reviewSummary.totalCents)}</strong>
                {reviewSummary.totalCents !== order.totalCents && (
                  <> (antes {formatMoney(order.totalCents)})</>
                )}
              </span>

              <span className="border-t pt-2">
                {reviewValues.needsInvoice ? (
                  <>
                    <strong>Facturación</strong>
                    <br />
                    {reviewValues.billingRazonSocial ||
                      "Sin razón social"} ·{" "}
                    {reviewValues.billingRfc || "Sin RFC"}
                    <br />
                    Régimen: {reviewValues.billingRegimenFiscal || "—"} · Uso
                    CFDI: {reviewValues.billingUsoCfdi || "—"}
                  </>
                ) : (
                  "Sin facturación"
                )}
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
