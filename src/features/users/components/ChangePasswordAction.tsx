import { Button } from "@heroui/react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { DialogModal } from "../../../components/ui/DialogModal";
import { ResultDialog } from "../../../components/ui/ResultDialog";
import { FormField } from "../../../components/ui/FormField";
import { getApiErrorMessage, getApiFieldErrors } from "../../../lib/api-error";
import {
  adminChangePasswordSchema,
  type AdminChangePasswordFormValues,
} from "../schemas/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import { useChangeUserPassword } from "../mutations/user-mutations";

export interface ChangePasswordActionProps {
  // user = usuario de esta fila (id, nombre y correo para los textos).
  user: { id: string; name: string; email: string };
  // isDisabled = deshabilitado desde fuera (ej. otra acción en curso).
  isDisabled?: boolean;
}

export const ChangePasswordAction = ({
  user,
  isDisabled = false,
}: ChangePasswordActionProps) => {
  const changePassword = useChangeUserPassword();
  const [formOpen, setFormOpen] = useState(false);
  // pendingValues = valores esperando confirmación (null = sin confirmar).
  const [pendingValues, setPendingValues] =
    useState<AdminChangePasswordFormValues | null>(null);
  // result = resultado a mostrar (null = sin diálogo de resultado).
  const [result, setResult] = useState<{
    kind: "success" | "error";
    description: string;
  } | null>(null);

  const form = useForm<AdminChangePasswordFormValues>({
    resolver: zodResolver(adminChangePasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
    mode: "onTouched",
  });

  // formId = id único del formulario por fila: el botón Guardar del pie
  // del Dialog lo envía con requestSubmit (ver components/Dialog).
  const formId = `admin-change-password-form-${user.id}`;

  // closeForm = cerrarFormulario: cierra el diálogo y limpia los
  // campos, para que la contraseña escrita no quede en pantalla ni
  // reaparezca al abrirlo de nuevo.
  const closeForm = () => {
    setFormOpen(false);
    setPendingValues(null);
    form.reset();
  };

  // onSubmit = alEnviar: NO guarda todavía; pide confirmación.
  const onSubmit = (values: AdminChangePasswordFormValues) => {
    setPendingValues(values);
  };

  // confirmSave = confirmarGuardado: ahora sí cambia la contraseña y
  // el resultado va al diálogo de resultado.
  const confirmSave = () => {
    if (!pendingValues) return;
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
          // Errores por campo del backend (ej. 422 en newPassword) van
          // bajo su campo; el mensaje general va en el diálogo. El
          // formulario NO se cierra ni se limpia: queda con los datos.
          const fieldErrors = getApiFieldErrors(error);
          if (fieldErrors.newPassword) {
            form.setError("newPassword", { message: fieldErrors.newPassword });
          }
          setResult({ kind: "error", description: getApiErrorMessage(error) });
        },
      },
    );
  };

  // handleResultClose = cerrarResultado: en éxito cierra también el
  // formulario; en error solo cierra el resultado y el formulario
  // sigue abierto con los datos. Se usa igual para el botón y para
  // Escape/fondo, porque el resultado va encima del formulario.
  const handleResultClose = () => {
    const wasSuccess = result?.kind === "success";
    setResult(null);
    if (wasSuccess) closeForm();
  };

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        isDisabled={isDisabled || changePassword.isPending}
        onPress={() => setFormOpen(true)}
      >
        Cambiar contraseña
      </Button>

      <DialogModal
        isOpen={formOpen}
        onOpenChange={(open) => {
          if (!open && !changePassword.isPending) closeForm();
        }}
        title={`Cambiar contraseña de ${user.name}`}
        description={`Escribe la nueva contraseña para ${user.email}. No se le pedirá cambiarla al iniciar sesión.`}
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
            description="Mínimo 12 caracteres."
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

      {/* Confirmación antes de guardar (patrón cuentas bancarias). */}
      <ConfirmDialog
        isOpen={pendingValues !== null}
        onOpenChange={(open) => {
          if (!open && !changePassword.isPending) setPendingValues(null);
        }}
        title={`¿Cambiar la contraseña de ${user.name}?`}
        description={
          <>
            La contraseña anterior de {user.name} ({user.email}) dejará de
            funcionar de inmediato y solo podrá entrar con la nueva.
          </>
        }
        confirmLabel="Sí, cambiar"
        cancelLabel="Volver"
        tone="primary"
        isConfirming={changePassword.isPending}
        onConfirm={confirmSave}
      />

      {/* Resultado: éxito cierra todo; error deja el formulario abierto. */}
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
