import { z } from "zod";

export const creditPaymentSchema = z
  .object({
    amountPesos: z
      .number({ message: "Escribe un monto válido" })
      .min(0.01, "El abono debe ser mayor a cero"),
    method: z.enum(["EFECTIVO", "TRANSFERENCIA", "DEPOSITO"]),
    bankAccountId: z.string().nullable(),
  })
  .superRefine((values, ctx) => {
    if (values.method !== "EFECTIVO" && !values.bankAccountId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["bankAccountId"],
        message: "Selecciona la cuenta destino",
      });
    }
  });

export type CreditPaymentFormValues = z.infer<typeof creditPaymentSchema>;
