import { pesosToCents } from "../../../lib/format";
import type { EditOrderFormValues, OrderItemFormValues } from "../schemas";
import type { CreateOrderItemInput, UpdateOrderInput } from "../types";
import type { OrderSummary } from "./order-totals";

// mapOrderItemInput = mapear un artículo del formulario al input de la
// API. Catálogo (productId): variantId + configuration + extras, SIN
// unitPriceCents (el servidor calcula el precio: base + deltas de
// opciones + extras). Campo abierto: unitPriceCents como siempre.
export const mapOrderItemInput = (
  it: OrderItemFormValues,
): CreateOrderItemInput => {
  const name = it.name.trim();
  const base = {
    // baseType = tipoBase: misma regla que el builder de edición, el
    // nombre recortado a 80 (pasa en ambos backends; el nombre completo
    // sobrevive en `name`).
    baseType: name.slice(0, 80),
    name,
    description: it.description?.trim() || undefined,
    quantity: it.quantity,
    size: it.size?.trim() || undefined,
    material: it.material?.trim() || undefined,
    color: it.color?.trim() || undefined,
    //   technique: it.technique?.trim() || undefined,
    productId: it.productId || undefined,
  };
  if (!base.productId) {
    // Campo abierto: el precio lo pone el usuario y se manda tal cual.
    return { ...base, unitPriceCents: pesosToCents(it.unitPricePesos) };
  }
  return {
    ...base,
    variantId: it.variantId || undefined,
    configuration: (it.configuration ?? []).map((c) => ({
      groupId: c.groupId,
      optionId: c.optionId,
      ...(c.text?.trim() ? { text: c.text.trim() } : {}),
    })),
    extras: (it.extras ?? []).map((e) => ({
      detail: e.detail.trim(),
      priceDeltaCents: pesosToCents(e.costPesos),
    })),
    // Sin unitPriceCents: lo calcula el servidor (precio autoritativo).
  };
};
// buildUpdateOrderInput = construirDatosDeActualizacion
export const buildUpdateOrderInput = (
  values: EditOrderFormValues,
  summary: OrderSummary,
): UpdateOrderInput => ({
  items: values.items.map(mapOrderItemInput),
  discountType: values.discountType,
  // Porcentaje solo si el descuento es PORCENTAJE; monto en centavos
  // (ya calculado en el resumen) solo si hay descuento.
  discountPercent:
    values.discountType === "PORCENTAJE" ? values.discountValue : undefined,
  discountCents:
    values.discountType !== "SIN_DESCUENTO" ? summary.discountCents : undefined,
  notes: values.notes?.trim() || undefined,
  expectedDeliveryDate: values.expectedDeliveryDate,
  needsInvoice: values.needsInvoice,
  billingRazonSocial: values.needsInvoice
    ? values.billingRazonSocial?.trim() || null
    : null,
  billingRfc: values.needsInvoice
    ? values.billingRfc?.trim().toUpperCase() || null
    : null,
  billingRegimenFiscal: values.needsInvoice
    ? values.billingRegimenFiscal?.trim() || null
    : null,
  billingUsoCfdi: values.needsInvoice
    ? values.billingUsoCfdi?.trim() || null
    : null,
});
