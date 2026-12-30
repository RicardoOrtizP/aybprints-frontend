// ---------------------------------------------------------------------------
// Esquemas zod del formulario de artículo del catálogo (sintaxis zod 4:
// `error:` para el mensaje de tipo inválido).
// El formulario trabaja en pesos; la conversión a centavos vive en api.ts.
// ---------------------------------------------------------------------------

import { z } from "zod";
import { variantKey } from "./types";

// pesos = monto en pesos: número válido, no negativo.
const pesos = z
  .number({ error: "Escribe un monto válido" })
  .min(0, "El monto no puede ser negativo");

// productVariantFormSchema = una variante: sus atributos y su existencia.
export const productVariantFormSchema = z.object({
  attributes: z
    .record(z.string(), z.string())
    .refine(
      (attrs) => Object.keys(attrs).length > 0,
      "La variante necesita al menos un atributo",
    ),
  stock: z
    .number({ error: "La existencia debe ser un número" })
    .int("La existencia debe ser un número entero")
    .min(0, "La existencia no puede ser negativa")
    .max(100000, "Existencia demasiado grande"),
});

// productOptionFormSchema = una opción: etiqueta y aumento en pesos.
export const productOptionFormSchema = z.object({
  label: z.string().min(1, "Escribe la opción").max(80, "Máximo 80 caracteres"),
  deltaPesos: pesos.max(1000000, "Aumento demasiado grande"),
});

// productOptionGroupFormSchema = un grupo de opciones.
// - SINGLE y MULTIPLE necesitan al menos 1 opción (el array ya exige min 1).
// - BOOLEAN y TEXT llevan exactamente 1 opción (es un sí/no o un texto,
//   no una lista para elegir): se valida en superRefine.
export const productOptionGroupFormSchema = z
  .object({
    name: z
      .string()
      .min(1, "Escribe el nombre del grupo")
      .max(80, "Máximo 80 caracteres"),
    type: z.enum(["SINGLE", "MULTIPLE", "BOOLEAN", "TEXT"]),
    required: z.boolean(),
    options: z
      .array(productOptionFormSchema)
      .min(1, "El grupo necesita al menos una opción")
      .max(50, "Demasiadas opciones en el grupo"),
  })
  .superRefine((group, ctx) => {
    if (
      (group.type === "BOOLEAN" || group.type === "TEXT") &&
      group.options.length !== 1
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Este tipo de grupo lleva exactamente una opción",
      });
    }
  });

// productFormSchema = todo el formulario de artículo.
// Los atributos son libres (de 0 a MAX_ATTRIBUTES) y paralelos a sus
// valores: cada atributo definido necesita al menos un valor elegible,
// y los nombres no se pueden repetir (sin distinguir mayúsculas).
// - Sin atributos, el artículo no lleva variantes: se vende como pieza
//   única y su existencia es el stock general.
// - Con atributos, tiene que haber al menos una variante generada, y
//   cada variante tiene que llevar exactamente esos atributos.
// Las variantes no pueden repetir la misma combinación de atributos
// (dos "Blanca · M" serían la misma variante dos veces): se valida en
// superRefine comparando por variantKey.
export const productFormSchema = z
  .object({
    name: z
      .string()
      .min(1, "El nombre del artículo es obligatorio")
      .max(120, "Máximo 120 caracteres"),
    description: z.string().max(500, "Máximo 500 caracteres"),
    sku: z.string().max(60, "Máximo 60 caracteres"),
    pricePesos: pesos.max(1000000, "Precio demasiado grande"),
    alertThreshold: z
      .number({ error: "El umbral debe ser un número" })
      .int("El umbral debe ser un número entero")
      .min(0, "El umbral no puede ser negativo")
      .max(100000, "Umbral demasiado grande"),
    isActive: z.boolean(),
    stock: z
      .number({ error: "La existencia debe ser un número" })
      .int("La existencia debe ser un número entero")
      .min(0, "La existencia no puede ser negativa")
      .max(100000, "Existencia demasiado grande"),
    attributeNames: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Escribe el nombre del atributo")
          .max(40, "Máximo 40 caracteres"),
      )
      .max(4, "Máximo 4 atributos por artículo"),
    attributeValues: z.array(
      z
        .array(z.string().max(40, "Máximo 40 caracteres"))
        .max(50, "Demasiados valores en el atributo"),
    ),
    variants: z
      .array(productVariantFormSchema)
      .max(200, "Demasiadas variantes"),
    optionGroups: z
      .array(productOptionGroupFormSchema)
      .max(20, "Demasiados grupos de opciones"),
  })
  .superRefine((values, ctx) => {
    const names = values.attributeNames.map((n) => n.trim().toLowerCase());
    const seenNames = new Set<string>();
    names.forEach((name, index) => {
      if (seenNames.has(name)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["attributeNames", index],
          message: "Ese nombre de atributo ya está en uso",
        });
      }
      seenNames.add(name);
    });
    if (values.attributeValues.length !== values.attributeNames.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["attributeValues"],
        message: "Los valores no coinciden con los atributos",
      });
    }
    values.attributeNames.forEach((name, index) => {
      if ((values.attributeValues[index] ?? []).length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["attributeValues", index],
          message: `El atributo "${name.trim()}" necesita al menos un valor`,
        });
      }
    });
    if (values.attributeNames.length === 0 && values.variants.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["variants"],
        message: "Sin atributos no puede haber variantes",
      });
    }
    if (values.attributeNames.length > 0 && values.variants.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["variants"],
        message: "Genera las combinaciones con los valores elegidos",
      });
    }
    const seen = new Set<string>();
    values.variants.forEach((variant, index) => {
      const key = variantKey(variant.attributes);
      if (seen.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["variants", index, "attributes"],
          message: "Esa combinación de atributos ya existe",
        });
      }
      seen.add(key);
      const variantKeys = Object.keys(variant.attributes).sort();
      const expectedKeys = [...values.attributeNames]
        .map((n) => n.trim())
        .sort();
      if (JSON.stringify(variantKeys) !== JSON.stringify(expectedKeys)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["variants", index, "attributes"],
          message: "La variante no coincide con los atributos definidos",
        });
      }
    });
  });

export type ProductFormValuesSchema = z.infer<typeof productFormSchema>;

// productFormDefaults = valores iniciales del formulario de alta.
// Umbral de stock bajo en 5 (el valor que usa el taller) y artículo
// activo por defecto; atributos Color y Tamaño como punto de partida
// (la Playera renombra el segundo a "Talla", el Termo a "Capacidad",
// el Llavero agrega "Material" y "Forma"...). Quitar los dos atributos
// deja el artículo como pieza única, con existencia general.
export const productFormDefaults = {
  name: "",
  description: "",
  sku: "",
  pricePesos: 0,
  alertThreshold: 5,
  isActive: true,
  stock: 0,
  attributeNames: ["Color", "Tamaño"],
  attributeValues: [[], []],
  variants: [],
  optionGroups: [],
} satisfies ProductFormValuesSchema;
