import { z } from "zod";

export const creditPaymentSchema = z.object({
  amountPesos: z
    .number({ message: "Escribe un monto válido" })
    .min(0.01, "El abono debe ser mayor a cero"),
  method: z.enum(["EFECTIVO", "TRANSFERENCIA", "DEPOSITO"]),
});

export type CreditPaymentFormValues = z.infer<typeof creditPaymentSchema>;
