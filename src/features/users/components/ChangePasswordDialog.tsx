import { useForm } from "react-hook-form";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { DialogModal } from "../../../components/ui/DialogModal";
import { FormField } from "../../../components/ui/FormField";
import { ResultDialog } from "../../../components/ui/ResultDialog";
import { getApiErrorMessage, getApiFieldErrors } from "../../../lib/api-error";
import {
  adminChangePasswordSchema,
  type AdminChangePasswordFormValues,
} from "../schemas/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useChangeUserPassword } from "../mutations/user-mutations";
import type { AdminUser } from "../types/user-types";

interface ChangePasswordDialogProps {
  // user = usuario al que se le cambia (null = cerrado).
  user: AdminUser | null;
  onClose: () => void;
}

export const ChangePasswordDialog = ({
  user,
  onClose,
}: ChangePasswordDialogProps) => {
  const changePassword = useChangeUserPassword();
  // pendingValues = valores esperando confirmación.
  const [pendingValues, setPendingValues] =
    useState<AdminChangePasswordFormValues | null>(null);
  const [result, setResult] = useState<{
    kind: "success" | "error";
    description: string;
  } | null>(null);

  const form = useForm<AdminChangePasswordFormValues>({
    resolver: zodResolver(adminChangePasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const formId = "admin-change-password-form";

  // closeAll = cerrarTodo: limpia campos para que la contraseña no
  // quede en pantalla ni reaparezca al abrir de nuevo.
  const closeAll = () => {
    setPendingValues(null);
    setResult(null);
    form.reset();
    onClose();
  };

  // onSubmit = alEnviar: NO guarda todavía; pide confirmación.
  const onSubmit = (values: AdminChangePasswordFormValues) => {
    setPendingValues(values);
  };

  // confirmSave = confirmarGuardado: ahora sí cambia la contraseña.
  const confirmSave = () => {
    if (!user || !pendingValues) return;
    changePassword.mutate(
      { userId: user.id, newPassword: pendingValues.newPassword },
      {
        onSuccess: () => {
          setPendingValues(null);
          setResult({
            kind: "success",
            description: `La contraseña de ${user.name} (${user.email}) quedó cambiada. Ya puede iniciar sesión con la nueva; no se le pedirá cambiarla al entrar.`,
          });
        },
        onError: (error) => {
          setPendingValues(null);
          const fieldErrors = getApiFieldErrors(error);
          if (fieldErrors.newPassword) {
            form.setError("newPassword", {
              message: fieldErrors.newPassword,
            });
          }
          setResult({
            kind: "error",
            description: getApiErrorMessage(error),
          });
        },
      },
    );
  };

  // handleResultClose = cerrarResultado: éxito cierra todo; error
  // solo el resultado, el formulario sigue con los datos.
  const handleResultClose = () => {
    const wasSuccess = result?.kind === "success";
    setResult(null);
    if (wasSuccess) closeAll();
  };

  return (
    <>
      <DialogModal
        isOpen={user !== null}
        onOpenChange={(open) => {
          if (!open && !changePassword.isPending) closeAll();
        }}
        title={`Cambiar contraseña de ${user?.name ?? ""}`}
        description={`Escribe la nueva contraseña para ${user?.email ?? ""}. No se le pedirá cambiarla al iniciar sesión.`}
        size="sm"
        formId={formId}
        confirmLabel="Cambiar contraseña"
        isConfirming={changePassword.isPending}
      >
        <form
          id={formId}
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-3"
        >
          <FormField
            control={form.control}
            name="newPassword"
            label="Nueva contraseña"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
            description="Mínimo 8 caracteres."
            isRequired
          />
          <FormField
            control={form.control}
            name="confirmPassword"
            label="Confirmar contraseña"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
            isRequired
          />
        </form>
      </DialogModal>

      <ConfirmDialog
        isOpen={pendingValues !== null}
        onOpenChange={(open) => {
          if (!open && !changePassword.isPending) setPendingValues(null);
        }}
        title={`¿Cambiar la contraseña de ${user?.name ?? ""}?`}
        description={
          <>
            La contraseña anterior de {user?.name} ({user?.email}) dejará de
            funcionar de inmediato y solo podrá entrar con la nueva.
          </>
        }
        confirmLabel="Sí, cambiar"
        cancelLabel="Volver"
        tone="primary"
        isConfirming={changePassword.isPending}
        onConfirm={confirmSave}
      />

      <ResultDialog
        isOpen={result !== null}
        onOpenChange={(open) => {
          if (!open) handleResultClose();
        }}
        kind={result?.kind ?? "success"}
        title={
          result?.kind === "error"
            ? "No se pudo cambiar la contraseña"
            : "¡Contraseña cambiada!"
        }
        description={result?.description}
        onConfirm={handleResultClose}
      />
    </>
  );
};
