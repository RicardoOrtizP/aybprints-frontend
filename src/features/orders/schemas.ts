import { z } from "zod";

// deliveryDateNotPast = la fecha de entrega no puede ser anterior a
// hoy (día local): hoy sí vale, ayer no. Se compara por día, no por
// hora, para que una entrega de hoy no falle por la hora actual.
// Si el texto no es una fecha válida, pasa (el formato lo valida el
// propio input type="date" y el min(1) de arriba).
function deliveryDateNotPast(value: string): boolean {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return true;
  const date = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date.getTime() >= today.getTime();
}

const pesos = z
  .number({ error: "Escribe un monto válido" })
  .min(0, "El monto no puede ser negativo");

// orderItemExtraSchema = extra del artículo: detalle libre (1-200) y
// costo adicional por pieza (>= 0). Los extras se suman al precio.
export const orderItemExtraSchema = z.object({
  detail: z
    .string()
    .min(1, { message: "Escribe el detalle del extra" })
    .max(200, " Máximo 200 caracteres"),
  costPesos: pesos.max(1000000, "Costo demasiado grande"),
});

// orderItemConfigurationSchema = una opción elegida de un grupo:
// qué grupo y qué opción. El texto solo aplica a grupos TEXT.
export const orderItemConfigurationSchema = z.object({
  groupId: z.string().min(1),
  optionId: z.string().min(1),
  text: z
    .string()
    .max(200, "Máximo 200 caracteres")
    .optional()
    .or(z.literal("")),
});
export type OrderItemExtraFormValues = z.infer<typeof orderItemExtraSchema>;
export type OrderItemConfigurationFormValues = z.infer<
  typeof orderItemConfigurationSchema
>;

// orderItemSchema = artículo del formulario. Los artículos de catálogo
// suman variantId + configuration + extras; el precio unitario es solo
// vista previa (el servidor lo calcula) y se recalcula en vivo.
// - variantRequired / requiredGroupIds / textGroupIds son datos
//   internos del configurador (los llena el detalle del producto al
//   cargar): zod NO conoce el catálogo, así que el componente le dice
//   qué es obligatorio para este producto (variante si tiene variantes,
//   grupos SINGLE/MULTIPLE/BOOLEAN/TEXT marcados como obligatorios, y
//   qué grupos piden texto). Con eso el superRefine sí puede validar:
//   variante obligatoria si hay producto con variantes; cada grupo
//   obligatorio presente; texto obligatorio si se elige opción TEXT.
export const orderItemSchema = z
  .object({
    name: z
      .string()
      .min(1, "El nombre del artículo es obligatorio")
      .max(120, "Máximo 120 caracteres"),
    description: z
      .string()
      .min(1, "La descripción del articulo es obligatoria.")
      .min(5, "La descripción debe tener al menos 8 caracteres")
      .max(500, "Máximo 500 caracteres"),
    quantity: z
      .number({ message: "La cantidad debe ser un número" })
      .int("La cantidad debe ser un número entero")
      .min(1, "La cantidad mínima es 1")
      .max(10000, "Cantidad demasiado grande"),
    size: z
      .string()
      .min(1, "El tamaño del artículo es obligatorio")
      .max(80, "Máximo 80 caracteres")
      .optional()
      .or(z.literal("")),
    material: z
      .string()
      .min(1, "El material del artículo es obligatorio")
      .max(80, "Máximo 80 caracteres")
      .optional()
      .or(z.literal("")),
    color: z
      .string()
      .min(1, "El color del artículo es obligatorio")
      .max(80, "Máximo 80 caracteres")
      .optional()
      .or(z.literal("")),
    //   technique: z.string().max(80, 'Máximo 80 caracteres').optional().or(z.literal('')),
    productId: z.string().optional().or(z.literal("")),
    variantId: z.string().optional().or(z.literal("")),
    // Sin .default(): los valores iniciales viven en newOrderDefaults /
    // emptyOrderItem / buildEditOrderDefaults. Con .default() el tipo
    // de ENTRADA de zod hace estos campos opcionales y deja de coincidir
    // con el tipo de SALIDA (z.infer), y el zodResolver de RHF rechaza
    // el formulario (error TS2322 en NewOrderForm/EditOrderForm).
    configuration: z.array(orderItemConfigurationSchema),
    extras: z
      .array(orderItemExtraSchema)
      .max(10, "Máximo 10 extras por articulo"),
    variantRequired: z.boolean(),
    requiredGroupIds: z.array(z.string()),
    textGroupIds: z.array(z.string()),
    unitPricePesos: pesos.max(1000000, "Precio demasiado grande"),
  })
  .superRefine((item, ctx) => {
    const isCatalog = !!item.productId?.trim();
    if (!isCatalog) return; // campo abierto sin configuración que validar
    if (item.variantRequired && !item.variantId?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["variantId"],
        message: "Elige la variante (color, talla...) del artículo.",
      });
    }
    for (const groupId of item.requiredGroupIds) {
      if (!item.configuration.some((c: any) => c.groupId === groupId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["configuration"],
          message: "Falta elegir una opción obligatoria del catálogo.",
        });
        break;
      }
    }
    for (const entry of item.configuration) {
      if (item.textGroupIds.includes(entry.groupId) && !entry.text?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["configuration"],
          message: "Escribe el texto de la opción personalizada",
        });
        break;
      }
    }
  });

export const newOrderSchema = z
  .object({
    phone: z
      .string()
      .min(1, "El teléfono del cliente es obligatorio")
      .min(10, "El teléfono debe tener al menos 8 dígitos")
      .max(10, "Máximo 20 caracteres"),
    name: z
      .string()
      .min(1, "El nombre del cliente es obligatorio")
      .max(120, "Máximo 120 caracteres"),
    customerId: z.string().optional().or(z.literal("")),
    expectedDeliveryDate: z
      .string()
      .min(1, "La fecha de entrega prevista es obligatoria"),
    referenceSource: z.enum([
      "SIN_REFERENCIA",
      "WHATSAPP",
      "TELEGRAM",
      "MESSENGER",
      "EMAIL",
    ]),
    paymentType: z.enum(["EFECTIVO", "TRANSFERENCIA", "CREDITO"]),
    creditWeeks: z.union([
      z.literal(1),
      z.literal(2),
      z.literal(4),
      z.literal(6),
      z.literal(8),
    ]),
    depositPesos: pesos,
    depositMethod: z.enum(["EFECTIVO", "TRANSFERENCIA", "DEPOSITO"]).optional(),
    depositBankAccountId: z.string().nullable().optional(),
    discountType: z.enum(["SIN_DESCUENTO", "PORCENTAJE", "MONTO_FIJO"]),
    discountValue: z.number().min(0, "El descuento no puede ser negativo"),
    needsInvoice: z.boolean(),
    billingRazonSocial: z
      .string()
      .max(200, "Máximo 200 caracteres")
      .optional()
      .or(z.literal("")),
    billingRfc: z
      .string()
      .max(13, "El RFC tiene máximo 13 caracteres")
      .optional()
      .or(z.literal("")),
    billingRegimenFiscal: z
      .string()
      .max(120, "Máximo 120 caracteres")
      .optional()
      .or(z.literal("")),
    billingUsoCfdi: z
      .string()
      .max(120, "Máximo 120 caracteres")
      .optional()
      .or(z.literal("")),
    // notes: z.string().max(1000, 'Máximo 1000 caracteres').optional().or(z.literal('')),
    items: z
      .array(orderItemSchema)
      .min(1, "Agrega al menos un artículo")
      .max(20, "Máximo 20 artículos"),
  })
  .superRefine((v, ctx) => {
    if (v.discountType === "PORCENTAJE" && v.discountValue > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discountValue"],
        message: "El porcentaje no puede pasar de 100",
      });
    }
    // Método del anticipo: si hay anticipo, el método es obligatorio y
    // debe ser coherente con el tipo de pago (ver depositMethod arriba).
    if (v.depositPesos > 0) {
      if (!v.depositMethod) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["depositMethod"],
          message: "Indica cómo se pagó el anticipo",
        });
      } else if (
        v.paymentType === "EFECTIVO" &&
        v.depositMethod !== "EFECTIVO"
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["depositMethod"],
          message: "Con pago en efectivo, el anticipo es en efectivo",
        });
      } else if (
        v.paymentType === "TRANSFERENCIA" &&
        v.depositMethod === "EFECTIVO"
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["depositMethod"],
          message:
            "Con pago por transferencia, el anticipo es transferencia o depósito",
        });
      }
      if (
        v.paymentType !== "EFECTIVO" &&
        (v.depositMethod === "TRANSFERENCIA" ||
          v.depositMethod === "DEPOSITO") &&
        !v.depositBankAccountId?.trim()
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["depositBankAccountId"],
          message: "Selecciona la cuenta destino",
        });
      }
    }
    /*if (v.needsInvoice) {
      if (!v.billingRazonSocial?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["billingRazonSocial"],
          message: "La razón social es obligatoria cuando se factura",
        });
      }
      if (!v.billingRfc?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["billingRfc"],
          message: "El RFC es obligatorio cuando se factura",
        });
      } else if (!/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/i.test(v.billingRfc.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["billingRfc"],
          message: "El RFC no tiene un formato válido",
        });
      }
      if (!v.billingRegimenFiscal?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["billingRegimenFiscal"],
          message: "El régimen fiscal es obligatorio cuando se factura",
        });
      }
      if (!v.billingUsoCfdi?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["billingUsoCfdi"],
          message: "El uso de CFDI es obligatorio cuando se factura",
        });
      }
    }*/
  });

export type NewOrderFormValues = z.infer<typeof newOrderSchema>;
export type OrderItemFormValues = z.infer<typeof orderItemSchema>;

// ---------------------------------------------------------------------------
// Formulario de edición de pedido (PATCH /orders/:id).
// Solo lo editable por contrato: artículos, descuento, notas y fecha de
// entrega prevista. El cliente, el tipo de pago, el anticipo y la factura
// NO se editan aquí, así que no forman parte de este esquema.
// El descuento usa la misma pareja que la creación: discountType +
// discountValue (porcentaje 0-100 o pesos, según el tipo).
// ---------------------------------------------------------------------------
const billingFields = {
  needsInvoice: z.boolean(),
  billingRazonSocial: z
    .string()
    .max(200, "Máximo 200 caracteres")
    .optional()
    .or(z.literal("")),
  billingRfc: z
    .string()
    .max(13, "El RFC tiene máximo 13 caracteres")
    .optional()
    .or(z.literal("")),
  billingRegimenFiscal: z
    .string()
    .max(120, "Máximo 120 caracteres")
    .optional()
    .or(z.literal("")),
  billingUsoCfdi: z
    .string()
    .max(120, "Máximo 120 caracteres")
    .optional()
    .or(z.literal("")),
};

export const editOrderSchema = z
  .object({
    items: z
      .array(orderItemSchema)
      .min(1, "Agrega al menos un artículo")
      .max(20, "Máximo 20 artículos"),
    discountType: z.enum(["SIN_DESCUENTO", "PORCENTAJE", "MONTO_FIJO"]),
    discountValue: z.number().min(0, "El descuento no puede ser negativo"),
    notes: z
      .string()
      .max(1000, "Máximo 1000 caracteres")
      .optional()
      .or(z.literal("")),
    expectedDeliveryDate: z
      .string()
      .min(1, "La fecha de entrega prevista es obligatoria"),
    ...billingFields,
  })
  .superRefine((v, ctx) => {
    if (v.discountType === "PORCENTAJE" && v.discountValue > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discountValue"],
        message: "El porcentaje no puede pasar de 100",
      });
    }
  });

export type EditOrderFormValues = z.infer<typeof editOrderSchema>;

export const newOrderDefaults: NewOrderFormValues = {
  phone: "",
  name: "",
  customerId: "",
  expectedDeliveryDate: "",
  referenceSource: "SIN_REFERENCIA",
  paymentType: "EFECTIVO",
  creditWeeks: 2,
  depositPesos: 0,
  depositMethod: undefined,
  depositBankAccountId: null,
  discountType: "SIN_DESCUENTO",
  discountValue: 0,
  needsInvoice: false,
  billingRazonSocial: "",
  billingRfc: "",
  billingRegimenFiscal: "",
  billingUsoCfdi: "",
  // notes: "",
  items: [
    {
      name: "",
      description: "",
      quantity: 1,
      size: "",
      material: "",
      color: "",
      productId: "",
      variantId: "",
      configuration: [],
      extras: [],
      variantRequired: false,
      requiredGroupIds: [],
      textGroupIds: [],
      unitPricePesos: 0,
    },
  ],
};

// -----------------------------------------------------------
// ---------------------------------------------------------------------------
// Esquemas de abono a la orden y de devolución al cancelar.
// Ambos comparten la misma forma (monto en pesos + método + cuenta
// destino condicional + referencia opcional) y las mismas reglas:
// - En transferencia/depósito la cuenta destino es obligatoria; en
//   efectivo no se pide (y no se manda: el backend da 422 si va).
// - El monto tiene tope: el saldo en el abono, lo pagado en la
//   devolución. Como el tope depende de la orden, el esquema se
//   construye con una función (build...Schema) que recibe el tope en
//   centavos y compara en centavos (sin errores de decimales).
// ---------------------------------------------------------------------------

// paymentMethodFields = campos comunes de método/cuenta/referencia.
const paymentMethodFields = {
  method: z.enum(["EFECTIVO", "TRANSFERENCIA", "DEPOSITO"]),
  // bankAccountId = cuenta destino elegida; null = aún sin elegir.
  bankAccountId: z.string().nullable(),
  reference: z.string().max(100, "Máximo 100 caracteres"),
};

// requireBankAccountForTransfer = exigirCuentaDestino: regla compartida
// de superRefine (cuenta obligatoria si no es efectivo).
const requireBankAccountForTransfer = (
  values: { method: string; bankAccountId: string | null },
  ctx: z.RefinementCtx,
) => {
  if (values.method !== "EFECTIVO" && !values.bankAccountId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["bankAccountId"],
      message: "Selecciona la cuenta destino",
    });
  }
};

// buildRegisterPaymentSchema = construirEsquemaDeAbono: el monto debe
// ser mayor a cero y no pasar el saldo de la orden (balanceCents).
export const buildRegisterPaymentSchema = (balanceCents: number) =>
  z
    .object({
      amountPesos: z
        .number({ error: "Escribe un monto válido" })
        .min(0.01, "El abono debe ser mayor a cero"),
      ...paymentMethodFields,
    })
    .superRefine((values, ctx) => {
      requireBankAccountForTransfer(values, ctx);
      if (Math.round(values.amountPesos * 100) > balanceCents) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["amountPesos"],
          message: "El abono no puede ser mayor al saldo",
        });
      }
    });

export type RegisterPaymentFormValues = z.infer<
  ReturnType<typeof buildRegisterPaymentSchema>
>;

// buildCancelOrderSchema = construirEsquemaDeCancelación: la devolución
// es opcional (withRefund = devolver dinero); si se devuelve, el monto
// debe ser mayor a cero y no pasar lo pagado (totalPaidCents =
// anticipo + abonos). Sin devolución, los demás campos se ignoran.
export const buildCancelOrderSchema = (totalPaidCents: number) =>
  z
    .object({
      withRefund: z.boolean(),
      amountPesos: z
        .number({ error: "Escribe un monto válido" })
        .min(0, "El monto no puede ser negativo"),
      ...paymentMethodFields,
    })
    .superRefine((values, ctx) => {
      if (!values.withRefund) return;
      requireBankAccountForTransfer(values, ctx);
      if (values.amountPesos <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["amountPesos"],
          message:
            'La devolución debe ser mayor a cero (o desmarca "Devolver dinero")',
        });
      }
      if (Math.round(values.amountPesos * 100) > totalPaidCents) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["amountPesos"],
          message: "La devolución no puede ser mayor a lo pagado",
        });
      }
    });

export type CancelOrderFormValues = z.infer<
  ReturnType<typeof buildCancelOrderSchema>
>;

// deliverOrderSchema = esquemaDeEntrega: liquidar el saldo al entregar
// es opcional (collect = casilla "Liquidar el saldo"); si se liquida,
// el método manda sobre la cuenta destino igual que en el abono
// (transferencia/depósito la exige, efectivo no la pide). Sin
// liquidar, método y cuenta se ignoran. No lleva referencia: el
// contrato de entrega no la acepta (collectBalance/collectMethod/
// collectBankAccountId).
export const deliverOrderSchema = z
  .object({
    // collect = liquidar el saldo al entregar (casilla del diálogo).
    collect: z.boolean(),
    method: paymentMethodFields.method,
    bankAccountId: paymentMethodFields.bankAccountId,
  })
  .superRefine((values, ctx) => {
    if (!values.collect) return;
    requireBankAccountForTransfer(values, ctx);
  });

export type DeliverOrderFormValues = z.infer<typeof deliverOrderSchema>;

// BillingFormValues = valores fiscales del formulario (la forma que
// captura BillingSection, igual en crear que en editar).
export type BillingFormValues = z.infer<z.ZodObject<typeof billingFields>>;
