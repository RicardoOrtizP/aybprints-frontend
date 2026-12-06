// ---------------------------------------------------------------------------
// NewOrderModal = Modal global de Nueva orden
// Vive montado UNA sola vez en AppLayout (junto a <CommandPalette />) y se
// abre desde cualquier página con el store (`openNewOrder`): la paleta de
// comandos, el botón de Órdenes y el botón de Kanban. No navega a
// /imprenta/nueva-orden: el formulario se ve SOBRE la página actual.
//
// Flujo en 3 pasos (igual que la apertura de caja):
// 1) Formulario en DialogModal: al enviar (válido) NO se manda el POST,
//    se guarda lo capturado y se abre la confirmación.
// 2) ConfirmDialog con el resumen (cliente, artículos, subtotal,
//    descuento, IVA, total, anticipo, saldo y pago): al confirmar se
//    manda el POST /orders. La confirmación se queda abierta con el
//    spinner hasta que la mutación termina.
// 3) Al éxito NO se navega a otra página: se muestra el recibo con todo
//    el desglose en un diálogo (OrderReceiptDialog), descargable. Al
//    fallar, un diálogo de error con el mensaje del backend y el
//    formulario intacto detrás, para corregir y reintentar.
//
// El efecto que vigilaba el cambio de ruta ya no existe: nada navega en
// este flujo (antes el formulario navegaba al detalle al guardar y ese
// cambio de ruta cerraba el modal); por eso tampoco se importan
// useLocation ni useRef.
// ---------------------------------------------------------------------------

import { useLocation } from "react-router-dom";
import { useOrderUiStore } from "../store";
import { useEffect, useRef, useState } from "react";
import { DialogModal } from "../../../components/ui/DialogModal";
import { formatMoney, pesosToCents } from "../../../lib/format";
import type { NewOrderFormValues } from "../schemas";
import type { OrderSummary } from "../lib/order-totals";
import {
  PAYMENT_TYPE_LABELS,
  type CreateOrderInput,
  type Order,
} from "../types";
import { useCreateOrder } from "../mutations";
import { getApiErrorMessage, getApiFieldErrors } from "../../../lib/api-error";
import { NewOrderForm } from "./NewOrderForm";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { OrderReceiptDialog } from "./OrderReceiptDialog";
import { Button } from "@heroui/react";

// buildCreateOrderInput = armarEntradaDeCrearOrden: convierte lo del
// formulario (pesos) al contrato de la API (centavos). El descuento en
// centavos ya viene calculado en el resumen (un solo lugar de cálculo).
const buildCreateOrderInput = (
  values: NewOrderFormValues,
  summary: OrderSummary,
): CreateOrderInput => ({
  customerId: values.customerId || undefined,
  // name: values.name.trim(),
  // phone: values.phone.trim(),
  customer: { name: values.name, phone: values.phone, channel: "PANEL" },
  expectedDeliveryDate: values.expectedDeliveryDate,
  referenceSource: values.referenceSource,
  paymentType: values.paymentType,
  creditWeeks:
    values.paymentType === "CREDITO" ? values.creditWeeks : undefined,
  depositCents: pesosToCents(values.depositPesos),
  discountType: values.discountType,
  discountCents: summary.discountCents,
  discountPercent:
    values.discountType === "PORCENTAJE" ? values.discountValue : undefined,
  needsInvoice: values.needsInvoice,
  billingRazonSocial: values.needsInvoice
    ? values.billingRazonSocial?.trim()
    : undefined,
  billingRfc: values.needsInvoice
    ? values.billingRfc?.trim().toUpperCase()
    : undefined,
  billingRegimenFiscal: values.needsInvoice
    ? values.billingRegimenFiscal?.trim()
    : undefined,
  billingUsoCfdi: values.needsInvoice
    ? values.billingUsoCfdi?.trim()
    : undefined,
  items: values.items.map((it) => ({
    baseType: "Personalizado",
    name: it.name.trim(),
    description: it.description?.trim() || undefined,
    quantity: it.quantity,
    size: it.size?.trim() || undefined,
    material: it.material?.trim() || undefined,
    color: it.color?.trim() || undefined,
    // technique: it.technique?.trim() || undefined,
    productId: it.productId || undefined,
    unitPriceCents: pesosToCents(it.unitPricePesos),
  })),
});

// PendingReview = revisión pendiente: lo capturado + su resumen, a la
// espera de que el usuario confirme en el diálogo de confirmación.
interface PendingReview {
  values: NewOrderFormValues;
  summary: OrderSummary;
}

export const NewOrderModal = () => {
  const isOpen = useOrderUiStore((s) => s.newOrderOpen);
  const closeNewOrder = useOrderUiStore((s) => s.closeNewOrder);
  const createOrder = useCreateOrder();

  // Paso 2: lo que se va a confirmar (null = sin confirmación abierta).
  const [pendingReview, setPendingReview] = useState<PendingReview | null>(
    null,
  );
  // Paso 3 (éxito): la orden que devolvió el POST (null = sin recibo).
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  // Paso 3 (error): mensaje del backend (null = sin error).
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // closeAll = cerrarTodo: apaga el modal global y limpia los 3 pasos.
  // Al volver a abrir, el formulario arranca limpio (se desmonta al cerrar).
  const closeAll = () => {
    closeNewOrder();
    setPendingReview(null);
    setCreatedOrder(null);
    setErrorMessage(null);
  };

  // handleReview = alRevisar: el formulario validó; guarda lo capturado
  // y abre la confirmación (aquí todavía NO se manda el POST).
  const handleReview = (values: NewOrderFormValues, summary: OrderSummary) => {
    setPendingReview({ values, summary });
  };

  // confirmCreate = confirmarCrear: manda el POST con lo revisado. La
  // confirmación se queda abierta con el spinner hasta que termina.
  const confirmCreate = () => {
    if (!pendingReview) return;
    const input = buildCreateOrderInput(
      pendingReview.values,
      pendingReview.summary,
    );
    createOrder.mutate(input, {
      onSuccess: (order) => {
        setPendingReview(null);
        setCreatedOrder(order);
      },
      onError: (error) => {
        setPendingReview(null);
        // El mensaje específico del backend primero (por campo si lo hay),
        // si no el mensaje general (igual que en la apertura de caja).
        const fieldErrors = getApiFieldErrors(error);
        setErrorMessage(
          Object.values(fieldErrors)[0] ?? getApiErrorMessage(error),
        );
      },
    });
  };

  if (!isOpen) {
    return null;
  }

  const reviewValues = pendingReview?.values ?? null;
  const reviewSummary = pendingReview?.summary ?? null;

  return (
    <>
      {/* Paso 1: el formulario. Se queda abierto detrás de la confirmación
          Y detrás del error (para corregir y reintentar sin volver a
          capturar); se cierra solo cuando aparece el recibo. Mientras la
          confirmación o el error están abiertos no se puede cerrar con Esc
          ni backdrop (isDismissable={false}) para no perder lo capturado. */}
      <DialogModal
        isOpen={!createdOrder}
        onOpenChange={(open) => {
          if (!open) closeAll();
        }}
        title="Nueva orden"
        description="Captura los datos de la nueva orden"
        size="lg"
        maxWidthClass="max-w-4xl!"
        isDismissable={pendingReview === null && errorMessage === null}
      >
        <NewOrderForm onClose={closeAll} onReview={handleReview} />
      </DialogModal>

      {/* Paso 2: la confirmación con el resumen de lo que se va a crear. */}
      <ConfirmDialog
        isOpen={pendingReview !== null}
        onOpenChange={(open) => {
          if (!open) setPendingReview(null);
        }}
        title="¿Crear la orden?"
        description={
          reviewValues && reviewSummary ? (
            <span className="flex flex-col gap-1 text-left">
              <span>
                Cliente: <strong>{reviewValues.name}</strong> (
                {reviewValues.name})
              </span>
              <span>
                {reviewValues.items.length} artículo
                {reviewValues.items.length === 1 ? "" : "s"} —{" "}
                {reviewValues.items
                  .map((it) => `${it.quantity} × ${it.name}`)
                  .join(", ")}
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
                Tipo de pago: {PAYMENT_TYPE_LABELS[reviewValues.paymentType]}
              </span>
            </span>
          ) : undefined
        }
        confirmLabel="Sí, crear orden"
        tone="primary"
        isConfirming={createOrder.isPending}
        onConfirm={confirmCreate}
      />

      {/* Paso 3 (éxito): el recibo con todo el desglose, descargable. */}
      {createdOrder && (
        <OrderReceiptDialog order={createdOrder} onClose={closeAll} />
      )}

      {/* Paso 3 (error): el mensaje del backend. "Entendido" (o X, backdrop
          o Esc) solo cierra ESTE diálogo y vuelve al formulario, que sigue
          con lo capturado, para corregir y reintentar. */}
      {errorMessage && (
        <DialogModal
          isOpen
          onOpenChange={(open) => {
            if (!open) setErrorMessage(null);
          }}
          title="No se pudo crear la orden"
          description={errorMessage}
          footer={
            <Button variant="primary" onPress={() => setErrorMessage(null)}>
              Entendido
            </Button>
          }
        >
          <p className="text-sm text-muted">
            Revisa los datos y vuelve a intentarlo; lo que capturaste sigue ahí.
          </p>
        </DialogModal>
      )}
    </>
  );
};

/* <OrderFormModal
        title="Nueva orden"
        subtitle="Captura los datos del cliente, los articulos y los montos"
        onClose={closeNewOrder}
      >
        {/* <NewOrderForm onClose={closeNewOrder} /> 

</OrderFormModal>  */
