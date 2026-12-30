import { Button } from "@heroui/react";
import { FormField } from "../../../components/ui/FormField";
import {
  bankAccountFormDefaults,
  bankAccountFormSchema,
  type BankAccountFormValues,
} from "../schemas";
import { getApiErrorMessage, getApiFieldErrors } from "../../../lib/api-error";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateBankAccount, useUpdateBankAccount } from "../mutations";
import { bankAccountLabel, type BankAccount } from "../types";
import { useState } from "react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { ResultDialog } from "../../../components/ui/ResultDialog";

interface BankAccountFormProps {
  // account = cuenta a editar; sin ella, es el alta.
  account?: BankAccount;
  // onSuccess = alGuardar: la cuenta ya quedó guardada (creada o editada).
  onSuccess: (account: BankAccount) => void;
  // onClose = alCerrar: cancelar sin guardar.
  onClose: () => void;
}

export function BankAccountForm({
  account,
  onSuccess,
  onClose,
}: BankAccountFormProps) {
  const createAccount = useCreateBankAccount();
  const updateAccount = useUpdateBankAccount();
  const isSaving = createAccount.isPending || updateAccount.isPending;
  const isEdit = !!account;

  // pendingValues - valores esperando confirmacion (null = sin confirmar)
  const [pendingValues, setPendingValues] =
    useState<BankAccountFormValues | null>(null);
  const [result, setResult] = useState<
    | { kind: "success"; account: BankAccount }
    | { kind: "error"; message: string }
    | null
  >(null);

  const form = useForm<BankAccountFormValues>({
    resolver: zodResolver(bankAccountFormSchema),
    defaultValues: account
      ? { holderName: account.holderName, accountEnding: account.accountEnding }
      : bankAccountFormDefaults,
  });

  // showServerError = mostrarErrorDelServidor: los errores por campo del
  // backend (ej. duplicado activo, 422) van bajo su campo; si no hay
  // ninguno reconocible, el mensaje general va como error raíz.
  const showServerError = (error: unknown) => {
    const fieldErrors = getApiFieldErrors(error);
    let applied = false;
    for (const [field, message] of Object.entries(fieldErrors)) {
      if (field === "holderName" || field === "accountEnding") {
        form.setError(field, { message });
        applied = true;
      }
    }
    const message = getApiErrorMessage(error);
    if (!applied) {
      form.setError("root.server", { message });
    }
    setResult({ kind: "error", message });
  };

  // onSubmit = alEnviar: crea o edita según haya cuenta precargada.
  const onSubmit = (values: BankAccountFormValues) => {
    setPendingValues(values);
  };

  // confirmSave = confirmarGuardado, ahora si crea o edita segun haya cuenta precargada y el resultado va al dialogo de resultado
  const confirmSave = () => {
    if (!pendingValues) return;
    const input = {
      holderName: pendingValues.holderName.trim(),
      accountEnding: pendingValues.accountEnding.trim(),
    };
    const handlers = {
      onSuccess: (saved: BankAccount) => {
        setPendingValues(null);
        setResult({ kind: "success", account: saved });
      },
      onError: (error: unknown) => {
        setPendingValues(null);
        showServerError(error);
      },
    };
    if (account) {
      updateAccount.mutate({ id: account.id, input }, handlers);
    } else {
      createAccount.mutate(input, handlers);
    }
  };

  // handleResultClose = cerrarResultado: en éxito avisa al padre (que
  // cierra el modal); en error solo cierra el diálogo y el formulario
  // sigue abierto con los datos. Se usa igual para el botón y para
  // Escape/backdrop, porque el diálogo va encima del modal del padre.
  const handleResultClose = () => {
    if (result?.kind === "success") {
      const saved = result.account;
      setResult(null);
      onSuccess(saved);
    } else {
      setResult(null);
    }
  };

  const pendingLabel = pendingValues
    ? `${pendingValues.holderName.trim()} ····${pendingValues.accountEnding.trim()}`
    : "";

  return (
    <>
      <form
        id="bank-account-form"
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-3"
      >
        <FormField
          control={form.control}
          name="holderName"
          label="Titular"
          placeholder="Ej. Richard A."
          isRequired
        />
        <FormField
          control={form.control}
          name="accountEnding"
          label="Terminación"
          placeholder="Ej. 4821"
          description="Solo los últimos dígitos (3 a 10), nunca el número completo."
          isRequired
        />
        {form.formState.errors.root?.server?.message && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {form.formState.errors.root.server.message}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="primary" type="submit" isPending={isSaving}>
            {account ? "Guardar cambios" : "Crear cuenta"}
          </Button>
          <Button variant="ghost" onPress={onClose} isDisabled={isSaving}>
            Cancelar
          </Button>
        </div>
      </form>

      {/* Confirmación antes de guardar, con el resumen de la cuenta */}
      <ConfirmDialog
        isOpen={pendingValues !== null}
        onOpenChange={(open) => {
          if (!open && !isSaving) setPendingValues(null);
        }}
        title={isEdit ? "¿Guardar los cambios?" : "¿Registrar esta cuenta?"}
        description={
          isEdit
            ? `La cuenta quedará como "${pendingLabel}". El historial ya registrado conserva su etiqueta anterior.`
            : `Se registrará "${pendingLabel}" como cuenta destino para transferencias y depósitos.`
        }
        confirmLabel={isEdit ? "Sí, guardar" : "Sí, registrar"}
        cancelLabel="Volver"
        tone="primary"
        isConfirming={isSaving}
        onConfirm={confirmSave}
      />

      {/* Resultado del guardado: éxito o error. */}
      {result && (
        <ResultDialog
          isOpen
          onOpenChange={(open) => {
            if (!open) handleResultClose();
          }}
          kind={result.kind}
          title={
            result.kind === "success"
              ? isEdit
                ? "¡Cambios guardados!"
                : "¡Cuenta registrada!"
              : isEdit
                ? "No se pudieron guardar los cambios"
                : "No se pudo registrar la cuenta"
          }
          description={
            result.kind === "success"
              ? isEdit
                ? `"${bankAccountLabel(result.account)}" quedó guardada.`
                : `"${bankAccountLabel(result.account)}" ya se puede usar como cuenta destino.`
              : result.message
          }
          onConfirm={handleResultClose}
        />
      )}
    </>
  );
}
