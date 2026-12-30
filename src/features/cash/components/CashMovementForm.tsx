import { useForm } from "react-hook-form";
import { useAddCashMovement } from "../mutations";
import { type CashMovementFormValues, cashMovementSchema } from "../schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card } from "@heroui/react";
import { pesosToCents } from "../../../lib/format";
import { FormField, FormSelect } from "../../../components/ui/FormField";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import { useState } from "react";
import type { CashMovementInput, CashMovementType } from "../types";
import { getApiErrorMessage } from "../../../lib/api-error";
type CloseCashResult = { ok: boolean; message: string };

export const CashMovementForm = () => {
  const addMovement = useAddCashMovement();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingCents, setPendingCents] = useState<number | null>(null);
  const [pendingConcept, setPendingConcept] = useState<string>("");
  const [pendingType, setPendingType] = useState<CashMovementType>("GASTO");
  const [result, setResult] = useState<CloseCashResult | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CashMovementFormValues>({
    resolver: zodResolver(cashMovementSchema),
    defaultValues: { type: "GASTO", concept: "", amountPesos: 0 },
  });

  const onSubmit = (values: CashMovementFormValues) => {
    setPendingCents(pesosToCents(values.amountPesos));
    setPendingConcept(values.concept);
    setPendingType(values.type);
    setShowConfirmDialog(true);

    // const { amountPesos, ...restValues } = values;
    // const amountCents = pesosToCents(amountPesos);
    // addMovement.mutate(
    //   { ...restValues, amountCents },
    //   {
    //     onSuccess: () => reset({ type: "GASTO", concept: "", amountPesos: 0 }),
    //   },
    // );
  };

  const confirmOpen = () => {
    if (pendingCents === null) return;
    addMovement.mutate(
      {
        amountCents: pendingCents,
        concept: pendingConcept,
        type: pendingType,
      },
      {
        onSuccess: () => {
          setShowConfirmDialog(false);
          (reset({ type: "GASTO", concept: "", amountPesos: 0 }),
            setResult({
              ok: true,
              message: "Movimiento registrado satisfactoriamente.",
            }));
        },
        onError: (error) => {
          setShowConfirmDialog(false);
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
      <div className="border border-slate-200 dark:border-zinc-900 rounded-xl bg-white dark:bg-zinc-900/50">
        <Card.Header className="px-6 pt-5 font-semibold dark:text-slate-100">
          Registrar movimiento
        </Card.Header>
        <Card.Content className="px-6 pb-6">
          <form onSubmit={handleSubmit(onSubmit)}>
            <FormSelect
              control={control}
              name="type"
              label="Tipo"
              options={[
                { value: "INGRESO", label: "Ingreso" },
                { value: "GASTO", label: "Gasto / salida" },
              ]}
            />
            <FormField
              control={control}
              label="Concepto"
              name="concept"
              placeholder="Ej. Compra de tinta"
            />
            <FormField
              control={control}
              name="amountPesos"
              label="Monto ($)"
              type="number"
              min={0}
              step={0.01}
              decimals={2}
            />

            <Button
              type="submit"
              variant="primary"
              isPending={addMovement.isPending}
              fullWidth
              className="mt-5"
            >
              Registrar
            </Button>
          </form>
        </Card.Content>
      </div>
      <ConfirmDialog
        isOpen={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        title="¿Regístrar movimiento?"
        description="Estás a punto de registrar un nuevo movimiento, ¿Deseas continuar?"
        confirmLabel="Sí, registrar movimiento"
        tone="primary"
        isConfirming={addMovement.isPending}
        onConfirm={confirmOpen}
      />
    </>
  );
};
