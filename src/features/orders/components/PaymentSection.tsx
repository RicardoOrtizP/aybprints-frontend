import type { Control, FieldErrors } from "react-hook-form";
import type { NewOrderFormValues } from "../schemas";
import {
  CREDIT_WEEKS_OPTIONS,
  DISCOUNT_TYPE_LABELS,
  PAYMENT_TYPE_LABELS,
  type DiscountType,
  type PaymentType,
} from "../types";
import { Card } from "@heroui/react";
import {
  FormCheckbox,
  FormField,
  FormSelect,
} from "../../../components/ui/FormField";
import { REGIMENES_FISCALES, USOS_CFDI } from "../constants";
import { validateURL } from "zod/v4/core";

interface Props {
  control: Control<NewOrderFormValues>; // control de react-hook-form
  errors: FieldErrors<NewOrderFormValues>; // errors: los muestra cada FormField; se recibe por firma uniforme
  paymentType: PaymentType; // tipo de pago actual (para el aviso de crédito)
  discountType: DiscountType; // tipo de descuento actual (para mostrar el valor)
  needsInvoice: boolean; // ¿requiere factura? (muestra los datos fiscales)
}

export const PaymentSection = ({
  control,
  paymentType,
  discountType,
  needsInvoice,
}: Props) => (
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
        {paymentType === "CREDITO" && (
          <FormSelect
            control={control}
            name="creditWeeks"
            label="Pagar en"
            options={CREDIT_WEEKS_OPTIONS.map((w) => ({
              value: w,
              label: `${w} semanas`,
            }))}
          />
        )}

        {/* Sin min: el zod min(0) debe poder mostrar su error en español. */}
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
        <p className="rounded-lg border border-blue-300 bg-blue-50 p-3 text-sm text-blue-800">
          Pago a crédito: el saldo quedará como crédito del cliente y se cobrará
          en pagos semanales desde el módulo de Créditos.
        </p>
      )}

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
            isRequired
          />
          {/* El RFC se guarda en mayúsculas al enviar (ver el modal);
              aquí se escribe tal cual. */}
          <FormField
            control={control}
            name="billingRfc"
            label="RFC"
            isRequired
          />
          <FormSelect
            control={control}
            name="billingRegimenFiscal"
            label="Régimen fiscal"
            options={REGIMENES_FISCALES.map((r) => ({ value: r, label: r }))}
            isRequired
          />
          <FormSelect
            control={control}
            name="billingUsoCfdi"
            label="Uso de CFDI"
            options={USOS_CFDI.map((u) => ({ value: u, label: u }))}
            isRequired
          />
        </div>
      )}
    </div>
  </div>
);
