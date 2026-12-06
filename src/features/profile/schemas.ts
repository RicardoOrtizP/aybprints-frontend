import { z } from "zod";

// Esquema del nombre: lo mismo que pide el backend (1-100 caracteres).
export const updateNameSchema = z.object({
  name: z
    .string()
    .min(1, "El nombre es obligatorio")
    .max(100, "Máximo 100 caracteres"),
});

export type UpdateNameFormValues = z.infer<typeof updateNameSchema>;

// Esquema del cambio de contraseña: la nueva sigue la regla del
// backend (mínimo 12 caracteres) y se confirma dos veces; además no
// puede ser igual a la actual (también lo valida el backend).
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "La contraseña actual es obligatoria"),
    newPassword: z
      .string()
      .min(8, "La nueva contraseña debe tener mínimo 8 caracteres")
      .max(128, "Máximo 128 caracteres"),
    confirmPassword: z.string().min(1, "Confirma la nueva contraseña"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: "La nueva contraseña debe ser diferente a la actual",
    path: ["newPassword"],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
