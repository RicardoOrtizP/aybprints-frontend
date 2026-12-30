import {
  Controller,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
} from "react-hook-form";
import type { NewOrderFormValues } from "../schemas";
import {
  CREDIT_WEEKS_OPTIONS,
  DEPOSIT_METHOD_LABELS,
  DISCOUNT_TYPE_LABELS,
  PAYMENT_TYPE_LABELS,
  type DepositMethod,
  type DiscountType,
  type PaymentType,
} from "../types";
import {
  FormCheckbox,
  FormField,
  FormSelect,
} from "../../../components/ui/FormField";
import { REGIMENES_FISCALES, USOS_CFDI } from "../constants";
import { useEffect } from "react";
import { BankAccountSelect } from "../../bank/components/BankAccountSelect";

interface Props {
  control: Control<NewOrderFormValues>; // control de react-hook-form
  errors: FieldErrors<NewOrderFormValues>; // errors: los muestra cada FormField; se recibe por firma uniforme
  paymentType: PaymentType; // tipo de pago actual (para el aviso de crédito)
  discountType: DiscountType; // tipo de descuento actual (para mostrar el valor)
  needsInvoice: boolean; // ¿requiere factura? (muestra los datos fiscales)
  depositPesos: number; // anticipo actual, si es > 0 se pregunta cómo se gagó
  setValue: UseFormSetValue<NewOrderFormValues>;
}
// depositMethodOptions = opciones de "¿Cómo se pagó el anticipo?" según
// el tipo de pago: EFECTIVO no pregunta (es efectivo); TRANSFERENCIA
// ofrece Transferencia o Depósito; CRÉDITO ofrece los tres.
const depositMethodOptions = (paymentType: PaymentType): DepositMethod[] => {
  if (paymentType === "TRANSFERENCIA") return ["TRANSFERENCIA", "DEPOSITO"];
  if (paymentType === "CREDITO")
    return ["EFECTIVO", "TRANSFERENCIA", "DEPOSITO"];
  return [];
};

export const PaymentSection = ({
  control,
  paymentType,
  discountType,
  needsInvoice,
  depositPesos,
  setValue,
}: Props) => {
  // depositMethod - método del anticipo elegido ahora: decide si
  // se muestra la cuenta destino (solo transferencia/destino)
  const depositMethod = useWatch({ control, name: "depositMethod" });
  // depositBankAccountId - cuenta destino elegida ahora (null = ninguna)
  const depositBankAccountId = useWatch({
    control,
    name: "depositBankAccountId",
  });

  // needDepositBankAccount - el anticipo necesita cuenta destino?
  /**
   * Solo con anticipo > 0 por transferencia/deposito, en efectivo el dinero va a la gaveta, no a una cuenta
   * y sin anticipo no hay nada que registrar. Con pago EFECTIVO ni se pregunta el método (se fija solo), asi que tampoco
   * la cuenta.
   */
  const needsDepositBankAccount =
    depositPesos > 0 &&
    (depositMethod === "TRANSFERENCIA" || depositMethod === "DEPOSITO");

  // Al cambiar a efectivo (o quitar el anticipo) se limpia la cuenta
  // elegida: si quedara guardada, al volver a transferencia reaparecería
  // preseleccionada sin que el usuario la confirme, y un valor viejo
  // nunca debe viajar en el payload (build-order-input ya lo protege;
  // esto deja el formulario mismo coherente). Solo se escribe si hay
  // valor, para no marcar el campo como tocado sin necesidad.
  useEffect(() => {
    if (!needsDepositBankAccount && depositBankAccountId) {
      setValue("depositBankAccountId", null, { shouldValidate: true });
    }
  }, [needsDepositBankAccount, depositBankAccountId, setValue]);
  return (
    <div className="border rounded-xl dark:bg-zinc-900/50 dark:border-zinc-900">
      <div className="px-6 pt-5 pb-2 font-semibold">
        Pago, descuento y facturación
      </div>
      <div className="flex flex-col gap-3 px-6 pb-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <FormSelect
            control={control}
            name="paymentType"
            label="Tipo de pago"
            options={Object.entries(PAYMENT_TYPE_LABELS).map(
              ([value, label]) => ({ value, label }),
            )}
          />
          <FormField
            control={control}
            name="depositPesos"
            label="Abono inicial / anticipo ($)"
            type="number"
            step={0.01}
            decimals={2}
          />
          <FormSelect
            control={control}
            name="discountType"
            label="Tipo de descuento"
            options={Object.entries(DISCOUNT_TYPE_LABELS).map(
              ([value, label]) => ({ value, label }),
            )}
          />
        </div>
        {/* Metodo del anticipo, solo cuando hay anticipo y el pago no es en efectivo, (en efectivo el método es obvio)
      En CREDITO tambien se pregunta el anticipo puede ser en efectivo aunque el resto quede a crédito */}
        <div className="grid gap-3 sm:grid-cols-3">
          {depositPesos > 0 && paymentType !== "EFECTIVO" && (
            <>
              <FormSelect
                control={control}
                name="depositMethod"
                label="¿Cómo se pagó el anticipo?"
                options={depositMethodOptions(paymentType).map((value) => ({
                  value,
                  label: DEPOSIT_METHOD_LABELS[value],
                }))}
                isRequired
              />
              {needsDepositBankAccount && (
                <Controller
                  control={control}
                  name="depositBankAccountId"
                  render={({ field, fieldState }) => (
                    <BankAccountSelect
                      value={field.value ?? null}
                      onChange={field.onChange}
                      label="Cuenta destino del anticipo"
                      name="depositBankAccountId"
                      isRequired
                      errorMessage={fieldState.error?.message}
                    />
                  )}
                />
              )}
            </>
          )}

          {discountType !== "SIN_DESCUENTO" && (
            <div className="max-w-xs">
              <FormField
                control={control}
                name="discountValue"
                label={
                  discountType === "PORCENTAJE"
                    ? "Porcentaje de descuento (%)"
                    : "Monto de descuento ($)"
                }
                type="number"
                step={discountType === "PORCENTAJE" ? 1 : 0.01}
                decimals={discountType === "PORCENTAJE" ? 0 : 2}
              />
            </div>
          )}

          {paymentType === "CREDITO" && (
            <div className="flex flex-col gap-3">
              <p className="rounded-lg border border-blue-300 bg-blue-50 p-3 text-sm text-blue-800">
                Pago a crédito: el saldo quedará como crédito del cliente y se
                cobrará en pagos semanales desde el módulo de Créditos.
              </p>
              {/* Semanas del plan: se definen aquí, al crear la orden (no en el
              detalle del crédito, donde el plan ya está fijado). */}
              <div className="max-w-xs">
                <FormSelect
                  control={control}
                  name="creditWeeks"
                  label="Pagar en"
                  options={CREDIT_WEEKS_OPTIONS.map((w) => ({
                    value: w,
                    label: `${w} semanas`,
                  }))}
                />
              </div>
            </div>
          )}
        </div>

        <FormCheckbox
          control={control}
          name="needsInvoice"
          label="¿El cliente requiere factura?"
        />

        {needsInvoice && (
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              control={control}
              name="billingRazonSocial"
              label="Razón social"
              // isRequired
            />
            {/* El RFC se guarda en mayúsculas al enviar (ver el modal);
              aquí se escribe tal cual. */}
            <FormField
              control={control}
              name="billingRfc"
              label="RFC"
              // isRequired
            />
            <FormSelect
              control={control}
              name="billingRegimenFiscal"
              label="Régimen fiscal"
              options={REGIMENES_FISCALES.map((r) => ({ value: r, label: r }))}
              // isRequired
            />
            <FormSelect
              control={control}
              name="billingUsoCfdi"
              label="Uso de CFDI"
              options={USOS_CFDI.map((u) => ({ value: u, label: u }))}
              // isRequired
            />
          </div>
        )}

        {/* <FormField control={control} name="notes" label="Notas" type="textarea" rows={2} /> */}
      </div>
    </div>
  );
};
