import { useState } from "react";
import { useVerifyUserEmail } from "../mutations/user-mutations";
import type { AdminUser } from "../types/user-types";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { getApiErrorMessage } from "../../../lib/api-error";
import { ResultDialog } from "../../../components/ui/ResultDialog";

interface VerifyEmailDialogProps {
  // user = usuario sin verificar (null = diálogo cerrado).
  user: AdminUser | null;
  // onClose = cerrar: la página limpia su estado.
  onClose: () => void;
}

export const VerifyEmailDialog = ({
  user,
  onClose,
}: VerifyEmailDialogProps) => {
  const verify = useVerifyUserEmail();
  // result = resultado a mostrar (null = aún sin resultado).
  const [result, setResult] = useState<{
    kind: "success" | "error";
    description: string;
  } | null>(null);

  // closeAll = cerrarTodo: limpia el resultado y avisa a la página.
  const closeAll = () => {
    setResult(null);
    onClose();
  };

  return (
    <>
      <ConfirmDialog
        isOpen={user !== null && result === null}
        onOpenChange={(open) => {
          if (!open && !verify.isPending) onClose();
        }}
        title={`¿Verificar el correo de ${user?.name ?? ""}?`}
        description={
          <>
            El correo {user?.email} quedará marcado como verificado y{" "}
            {user?.name} podrá iniciar sesión sin abrir el enlace de
            verificación.
          </>
        }
        confirmLabel="Verificar correo"
        tone="primary"
        isConfirming={verify.isPending}
        onConfirm={() => {
          if (!user) return;
          verify.mutate(user.id, {
            onSuccess: () =>
              setResult({
                kind: "success",
                description: `El correo de ${user.name} (${user.email}) quedó verificado. Ya puede iniciar sesión.`,
              }),
            onError: (error) =>
              setResult({
                kind: "error",
                description: getApiErrorMessage(error),
              }),
          });
        }}
      />

      <ResultDialog
        isOpen={result !== null}
        onOpenChange={(open) => {
          if (!open) closeAll();
        }}
        kind={result?.kind ?? "success"}
        title={
          result?.kind === "error"
            ? "No se pudo verificar el correo"
            : "¡Correo verificado!"
        }
        description={result?.description}
        onConfirm={closeAll}
      />
    </>
  );
};
