// ---------------------------------------------------------------------------
// buildCreateOrderInput = armarEntradaDeCrearOrden: convierte lo del
// formulario (pesos) al contrato de la API (centavos). El descuento en
// centavos ya viene calculado en el resumen (un solo lugar de cálculo).
//
// Vive en su propio archivo (sin React) para poder probarlo en Node sin
// montar el modal: el contrato con el backend es justo lo que este
// archivo garantiza.
// ---------------------------------------------------------------------------

import { pesosToCents } from "../../../lib/format";
import type { NewOrderFormValues, OrderItemFormValues } from "../schemas";
import type { CreateOrderInput, CreateOrderItemInput } from "../types";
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

// depositMethodFor = método del anticipo que se manda al crear: el del
// formulario si viene; si no (por ejemplo, un formulario viejo), el
// coherente con el tipo de pago. Sin anticipo no se manda nada.
const depositMethodFor = (
  values: NewOrderFormValues,
): CreateOrderInput["depositMethod"] => {
  if (pesosToCents(values.depositPesos) <= 0) return undefined;
  if (values.depositMethod) return values.depositMethod;
  if (values.paymentType === "EFECTIVO") return "EFECTIVO";
  return "TRANSFERENCIA";
};

// depositBankAccountIdFor = cuenta destino del anticipo que se manda:
// solo con anticipo > 0 pagado por transferencia/depósito. En efectivo
// o sin anticipo va undefined (mandarla con efectivo es 422 en el
// backend), aunque el formulario conserve un valor viejo.
const depositBankAccountIdFor = (
  values: NewOrderFormValues,
): CreateOrderInput["depositBankAccountId"] => {
  const method = depositMethodFor(values);
  if (method !== "TRANSFERENCIA" && method !== "DEPOSITO") return undefined;
  return values.depositBankAccountId?.trim() || undefined;
};

export const buildCreateOrderInput = (
  values: NewOrderFormValues,
  summary: OrderSummary,
): CreateOrderInput => ({
  customerId: values.customerId || undefined,
  customer: values.customerId
    ? undefined
    : {
        name: values.name.trim(),
        phone: values.phone.trim(),
        channel: "PANEL",
      },
  expectedDeliveryDate: values.expectedDeliveryDate,
  referenceSource: values.referenceSource,
  paymentType: values.paymentType,
  creditWeeks:
    values.paymentType === "CREDITO" ? values.creditWeeks : undefined,
  depositCents: pesosToCents(values.depositPesos),
  depositMethod: depositMethodFor(values),
  depositBankAccountId: depositBankAccountIdFor(values),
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
  //   notes: values.notes?.trim() || undefined,
  items: values.items.map(mapOrderItemInput),
});
