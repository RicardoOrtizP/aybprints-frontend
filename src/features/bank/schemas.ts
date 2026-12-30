// ---------------------------------------------------------------------------
// Esquema zod del formulario de cuenta bancaria (sintaxis zod 4).
// La terminación es SOLO dígitos (3 a 10): nunca el número completo.
// El backend repite estas reglas y además rechaza el duplicado activo
// con 422 por campo.
// ---------------------------------------------------------------------------

import { z } from "zod";

// bankAccountFormSchema = formulario de alta/edición de cuenta.
export const bankAccountFormSchema = z.object({
  holderName: z
    .string()
    .trim()
    .min(1, "Escribe el nombre del titular")
    .max(120, "Máximo 120 caracteres"),
  accountEnding: z
    .string()
    .trim()
    .regex(
      /^\d{3,10}$/,
      "La terminación son solo dígitos, de 3 a 10 (ej. 4821)",
    ),
});

export type BankAccountFormValues = z.infer<typeof bankAccountFormSchema>;

// bankAccountFormDefaults = valores iniciales del formulario de alta.
export const bankAccountFormDefaults: BankAccountFormValues = {
  holderName: "",
  accountEnding: "",
};
