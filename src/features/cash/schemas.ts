import { z } from "zod";

export const openCashSchema = z.object({
  openigPesos: z
    .number({ message: "Escribe un monto válido" })
    .min(0, "El monto inicial no puede ser negativo"),
});

export const cashMovementSchema = z.object({
  type: z.enum(["INGRESO", "GASTO"]),
  concept: z
    .string()
    .min(1, "El concepto es obligatorio")
    .max(200, "Máximo 200 caracteres"),
  amountPesos: z
    .number({ message: "Escribe un monto váildo" })
    .min(0.01, "El monto debe ser mayor a cero"),
});

export const closeCashSchema = z.object({
  countedPesos: z
    .number({ message: "Escribe un monto válido" })
    .min(0, "El monto contado no puede ser negativo"),
  closingType: z.enum(["DIARIO", "SEMANAL", "MENSUAL"]),
});

export type OpenCashFormValues = z.infer<typeof openCashSchema>;
export type CashMovementFormValues = z.infer<typeof cashMovementSchema>;
export type CloseCashFormValues = z.infer<typeof closeCashSchema>;
