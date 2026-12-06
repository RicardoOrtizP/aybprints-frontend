import { z } from "zod";

const pesos = z
  .number({ message: "Escribe un monto válido" })
  .min(0, "El monto no puede ser negativo");

export const orderItemSchema = z.object({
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
    .max(80, "Máximo 80 caracteres"),
  material: z
    .string()
    .min(1, "El material del artículo es obligatorio")
    .max(80, "Máximo 80 caracteres"),
  color: z
    .string()
    .min(1, "El color del artículo es obligatorio")
    .max(80, "Máximo 80 caracteres"),
  //   technique: z.string().max(80, 'Máximo 80 caracteres').optional().or(z.literal('')),
  productId: z.string().optional().or(z.literal("")),
  unitPricePesos: pesos.max(1000000, "Precio demasiado grande"),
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
      z.literal(2),
      z.literal(4),
      z.literal(6),
      z.literal(8),
    ]),
    depositPesos: pesos,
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
    if (v.needsInvoice) {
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
    }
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
  creditWeeks: 4,
  depositPesos: 0,
  discountType: "SIN_DESCUENTO",
  discountValue: 0,
  needsInvoice: false,
  billingRazonSocial: "",
  billingRfc: "",
  billingRegimenFiscal: "",
  billingUsoCfdi: "",
  items: [
    {
      name: "",
      description: "",
      quantity: 1,
      size: "",
      material: "",
      color: "",
      productId: "",
      unitPricePesos: 0,
    },
  ],
};
