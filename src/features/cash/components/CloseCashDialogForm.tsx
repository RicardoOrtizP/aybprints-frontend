import { useEffect, useState } from "react";
import { useCloseCashSession } from "../mutations";
import { useForm } from "react-hook-form";
import { type CloseCashFormValues, closeCashSchema } from "../schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { formatMoney, pesosToCents } from "../../../lib/format";
import type { CashClosingType } from "../types";
import { getApiErrorMessage } from "../../../lib/api-error";
import { DialogModal } from "../../../components/ui/DialogModal";
import { FormField, FormSelect } from "../../../components/ui/FormField";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { Button } from "@heroui/react";

type CloseCashResult = { ok: boolean; message: string };

export const CloseCashDialogForm = ({
  isOpen,
  onOpenChange,
  expectedCents,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  expectedCents: number;
}) => {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingCents, setPendinCents] = useState<number | null>(null);
  const [closeType, setCloseType] = useState<CashClosingType>("DIARIO");
  const [result, setResult] = useState<CloseCashResult | null>(null);

  const closeCash = useCloseCashSession();

  const {
    control,
    handleSubmit,
    reset,
    watch,
    trigger,
    formState: { errors, isValid },
  } = useForm<CloseCashFormValues>({
    resolver: zodResolver(closeCashSchema),
    defaultValues: { countedPesos: 0, closingType: "DIARIO" },
    mode: "onBlur",
  });
  useEffect(() => {
    if (isOpen) {
      reset({ closingType: "DIARIO", countedPesos: 0 });
      void trigger;
    }
  }, [isOpen, reset, trigger]);

  const countedPesos = watch("countedPesos") ?? 0;
  const differenceCents = pesosToCents(countedPesos) - expectedCents;

  const onSubmit = (values: CloseCashFormValues) => {
    setPendinCents(pesosToCents(values.countedPesos));
    setCloseType(values.closingType);
    setShowConfirmDialog(true);
  };

  const confirmOpen = () => {
    if (pendingCents === null) return;
    closeCash.mutate(
      { closingType: closeType, countedCents: pendingCents },
      {
        onSuccess: () => {
          setShowConfirmDialog(false);
          onOpenChange(false);
          setResult({
            ok: true,
            message: `La caja se ha cerrado satisfactoriamente`,
          });
        },
        onError: (error) => {
          setShowConfirmDialog(false);
          onOpenChange(false);
          // mensaje especifico del backend
          const fieldErrors = getApiErrorMessage(error);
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
        title="Cierre de caja"
        description="Cierre de caja con el monto contado en caja."
        size="md"
        formId="close-cash-form"
        confirmLabel="Cerrar caja"
        isConfirming={closeCash.isPending}
        isConfirmDisabled={!isValid}
        isDismissable={!closeCash.isPending}
      >
        <form
          id="close-cash-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-3"
        >
          <div>
            <FormSelect
              control={control}
              name="closingType"
              label="Tipo de cierre"
              options={[{ value: "DIARIO", label: "Diario" }]}
            />
            <FormField
              control={control}
              name="countedPesos"
              label="Monto final en caja ($)"
              type="number"
              step={0.01}
              decimals={2}
            />
          </div>
        </form>
        <div className="flex flex-col gap-1 text-sm mt-4">
          <div className="flex justify-between">
            <span>Esperado</span>
            <span className="text-slate-700 dark:text-slate-200">
              {formatMoney(expectedCents)}
            </span>
          </div>
          <div className="flex justify-between mt-2">
            <span>Contado</span>
            <span className="text-slate-700 dark:text-slate-200">
              {formatMoney(pesosToCents(countedPesos))}
            </span>
          </div>
          <div className="flex justify-between font-bold mt-2">
            <span>Diferencia</span>
            <span
              className={
                differenceCents === 0
                  ? "text-slate-700 dark:text-slate-200"
                  : differenceCents > 0
                    ? "text-green-700"
                    : "text-red-700"
              }
            >
              {differenceCents > 0 ? "+" : ""}
              {formatMoney(differenceCents)}
              {differenceCents === 0
                ? " (cuadra)"
                : differenceCents > 0
                  ? " (sobrante)"
                  : " (faltante)"}
            </span>
          </div>
        </div>
      </DialogModal>
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        title="¿Cerrar caja?"
        description={
          pendingCents !== null ? (
            <>
              Vas a cerrar la caja con{" "}
              <strong>{formatMoney(pendingCents)}</strong>, contado en caja.
              ¿Estas seguro?
            </>
          ) : undefined
        }
        confirmLabel="Si, cerrar caja"
        tone="primary"
        isConfirming={closeCash.isPending}
        onConfirm={confirmOpen}
      />
      <DialogModal
        isOpen={result !== null}
        onOpenChange={(open) => {
          if (!open) setResult(null);
        }}
        title={result?.ok ? "Caja cerrada" : "No se pudo cerrar la caja"}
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
