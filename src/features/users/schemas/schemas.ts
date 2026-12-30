// adminChangePasswordSchema = esquema de «Cambiar contraseña» de un
// usuario desde Usuarios (solo ADMIN). Misma regla que el cambio de
// contraseña del perfil y que el DTO del backend: mínimo 12
// caracteres. Se escribe dos veces para no guardar un error de dedo:
// si no coinciden, no se llama al backend. NO se pide la contraseña

import z from "zod";

// anterior: el ADMIN no la sabe.
export const adminChangePasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(1, "La nueva contraseña es obligatoria")
      .min(8, "La nueva contraseña debe tener mínimo 8 caracteres")
      .max(128, "La nueva contraseña debe tener máximo 128 caracteres"),
    confirmPassword: z.string().min(1, "Confirma la nueva contraseña"),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export type AdminChangePasswordFormValues = z.infer<
  typeof adminChangePasswordSchema
>;
