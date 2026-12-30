import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { FormField, FormSelect } from "../../../components/ui/FormField";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "../payment-types";
import { BankAccountSelect } from "../../bank/components/BankAccountSelect";

// PaymentFieldsValues = forma mínima que el formulario padre debe tener.
export interface PaymentFieldsValues {
  method: PaymentMethod;
  bankAccountId: string | null;
  reference?: string;
}

interface PaymentMethodFieldsProps<
  T extends PaymentFieldsValues & FieldValues,
> {
  control: Control<T>;
  // method = método elegido ahora (el padre lo observa con useWatch):
  // decide si se muestra la cuenta destino.
  method: PaymentMethod;
  // methodLabel = etiqueta del select de método ("Método de pago" en el
  // abono, "Método de devolución" al cancelar...).
  methodLabel?: string;
  // showReference = mostrar la referencia opcional (el pago de crédito
  // no la pide: su DTO no la acepta).
  showReference?: boolean;
}

export function PaymentMethodFields<
  T extends PaymentFieldsValues & FieldValues,
>({
  control,
  method,
  methodLabel = "Método de pago",
  showReference = true,
}: PaymentMethodFieldsProps<T>) {
  // needsBankAccount = ¿necesita cuenta destino? Solo transferencia y
  // depósito: el efectivo va a la gaveta, no a una cuenta.
  const needsBankAccount = method !== "EFECTIVO";

  return (
    <>
      <FormSelect
        control={control}
        name={"method" as Path<T>}
        label={methodLabel}
        options={Object.entries(PAYMENT_METHOD_LABELS).map(
          ([value, label]) => ({
            value,
            label,
          }),
        )}
        isRequired
      />
      {needsBankAccount && (
        <Controller
          control={control}
          name={"bankAccountId" as Path<T>}
          render={({ field, fieldState }) => (
            <BankAccountSelect
              value={(field.value as string | null) ?? null}
              onChange={field.onChange}
              isRequired
              errorMessage={fieldState.error?.message}
            />
          )}
        />
      )}
      {showReference && (
        <FormField
          control={control}
          name={"reference" as Path<T>}
          label="Referencia (opcional)"
          placeholder="Ej. folio de la transferencia"
        />
      )}
    </>
  );
}
