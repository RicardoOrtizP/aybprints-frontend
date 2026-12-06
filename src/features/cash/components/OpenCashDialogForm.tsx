import { useForm } from "react-hook-form";
import { type OpenCashFormValues, openCashSchema } from "../schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormField } from "../../../components/ui/FormField";
import { useOpenCashSession } from "../mutations";
import { formatMoney, pesosToCents } from "../../../lib/format";
import { useEffect, useState } from "react";
import { DialogModal } from "../../../components/ui/DialogModal";
import { getApiErrorMessage, getApiFieldErrors } from "../../../lib/api-error";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { Button } from "@heroui/react";

type OpenCashResult = { ok: boolean; message: string };

export const OpenCashDialogForm = ({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingCents, setPendingCents] = useState<number | null>(null);
  const [result, setResult] = useState<OpenCashResult | null>(null);

  const openCash = useOpenCashSession();
  const {
    control,
    handleSubmit,
    reset,
    trigger,
    formState: { errors, isValid },
  } = useForm<OpenCashFormValues>({
    resolver: zodResolver(openCashSchema),
    defaultValues: { openigPesos: 0 },
    mode: "all",
  });

  useEffect(() => {
    if (isOpen) {
      reset({ openigPesos: 0 });
      void trigger;
    }
  }, [isOpen, reset, trigger]);

  const onSubmit = async (values: OpenCashFormValues) => {
    setPendingCents(pesosToCents(values.openigPesos));
    setShowConfirmDialog(true);
  };

  const confirmOpen = () => {
    if (pendingCents === null) return;
    openCash.mutate(
      { openingCents: pendingCents },
      {
        onSuccess: () => {
          setShowConfirmDialog(false);
          onOpenChange(false);
          setResult({
            ok: true,
            message: `La caja se abrió con ${formatMoney(pendingCents)} de monto inicial.`,
          });
        },
        onError: (error) => {
          setShowConfirmDialog(false);
          onOpenChange(false);
          // mensaje especifico del backend
          const fieldErrors = getApiFieldErrors(error);
          setResult({
            ok: false,
            message: Object.values(fieldErrors)[0] ?? getApiErrorMessage(error),
          });
        },
      },
    );
  };

  return (
    <>
      <DialogModal
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        title="Apertura de caja"
        description="No hay una caja abierta hoy. Registra el monto inicial para abrirla."
        size="md"
        formId="open-cash-form"
        confirmLabel="Abrir caja"
        isConfirming={openCash.isPending}
        isConfirmDisabled={!isValid}
        isDismissable={!openCash.isPending}
      >
        <form
          id="open-cash-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-3"
        >
          <div>
            <FormField
              control={control}
              name="openigPesos"
              label="Monto inicial en caja ($)"
              type="number"
              step={0.01}
              decimals={2}
            />
          </div>
        </form>
      </DialogModal>
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        title="¿Abrir la caja?"
        description={
          pendingCents !== null ? (
            <>
              Vas a abrir la caja con{" "}
              <strong>{formatMoney(pendingCents)}</strong> de monto inicial.
            </>
          ) : undefined
        }
        confirmLabel="Sí, abrir caja"
        tone="primary"
        isConfirming={openCash.isPending}
        onConfirm={confirmOpen}
      />
      <DialogModal
        isOpen={result !== null}
        onOpenChange={(open) => {
          if (!open) setResult(null);
        }}
        title={result?.ok ? "Caja abierta" : "No se pudo abrir la caja"}
        description={result?.message}
        size="sm"
        footer={
          <Button
            variant={result?.ok ? "primary" : "secondary"}
            onPress={() => setResult(null)}
          >
            Entendido
          </Button>
        }
      >
        {null}
      </DialogModal>
    </>
  );
};
