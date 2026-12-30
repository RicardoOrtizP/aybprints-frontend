import { Button } from "@heroui/react";
import { useState } from "react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { getApiErrorMessage } from "../../../lib/api-error";
import { ResultDialog } from "../../../components/ui/ResultDialog";
import { useVerifyUserEmail } from "../mutations/user-mutations";

export interface VerifyEmailActionProps {
  user: { id: string; name: string; email: string };
  isDisabled?: boolean;
}

export const VerifyEmailAction = ({
  user,
  isDisabled = false,
}: VerifyEmailActionProps) => {
  const verify = useVerifyUserEmail();
  const [confirmOpen, setConfirmOpen] = useState(false);
  // result = resultado a mostrar (null = sin dialogo de resultado)
  const [result, setResult] = useState<{
    kind: "success" | "error";
    description: string;
  } | null>(null);

  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        isDisabled={isDisabled || verify.isPending}
        onPress={() => setConfirmOpen(true)}
      >
        Verificar correo
      </Button>
      <ConfirmDialog
        isOpen={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`¿Verificar el correo de ${user.name}?`}
        description={
          <>
            El correo {user.email} quedará marcado como verificado y {user.name}{" "}
            podrá iniciar sesión sin abrir el enlace de verificación.
          </>
        }
        confirmLabel="Verificar correo"
        tone="primary"
        isConfirming={verify.isPending}
        onConfirm={() => {
          verify.mutate(user.id, {
            onSuccess: () => {
              setConfirmOpen(false);
              setResult({
                kind: "success",
                description: `El correo de ${user.name} (${user.email}) quedó verificado. Ya puede iniciar sesión.`,
              });
            },
            onError: (error) => {
              setConfirmOpen(false);
              setResult({
                kind: "error",
                description: getApiErrorMessage(error),
              });
            },
          });
        }}
      />

      <ResultDialog
        isOpen={result !== null}
        onOpenChange={(open) => {
          if (!open) setResult(null);
        }}
        kind={result?.kind ?? "success"}
        title={
          result?.kind === "error"
            ? "No se pudo verificar el correo"
            : "¡Correo verificado!"
        }
        description={result?.description}
        onConfirm={() => setResult(null)}
      />
    </>
  );
};
