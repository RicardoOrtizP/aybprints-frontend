import { useWatch, type Control, type FieldValues } from "react-hook-form";
import {
  FormCheckbox,
  FormField,
  FormSelect,
} from "../../../components/ui/FormField";
import { REGIMENES_FISCALES, USOS_CFDI } from "../constants";
import type { BillingFormValues } from "../schemas";
import {
  billingMissingFieldsOf,
  billingMissingLabels,
  type BillingValuesLike,
} from "../types";

// BillingSectionProps = propiedades de la sección de datos fiscales.
interface BillingSectionProps<T extends FieldValues> {
  // control = control de react-hook-form del formulario padre (crear o
  // editar; ambos traen los mismos campos fiscales, ver billingFields).
  control: Control<T>;
  // needsInvoice = ¿requiere facturación? (muestra los campos fiscales).
  needsInvoice: boolean;
}

// BillingSection = Sección de Datos fiscales
export function BillingSection<T extends FieldValues>({
  control,
  needsInvoice,
}: BillingSectionProps<T>) {
  // billingControl = el mismo control, visto con la forma fiscal: los
  // dos formularios (crear/editar) comparten estos nombres de campo.
  const billingControl = control as unknown as Control<BillingFormValues>;
  // watchedBilling = valores fiscales actuales, para el aviso en vivo
  // de faltantes (sin bloquear: solo informa qué falta).
  const watchedBilling = useWatch({
    control: billingControl,
    name: [
      "billingRazonSocial",
      "billingRfc",
      "billingRegimenFiscal",
      "billingUsoCfdi",
    ],
  });
  const [billingRazonSocial, billingRfc, billingRegimenFiscal, billingUsoCfdi] =
    watchedBilling;
  const missingFields = billingMissingFieldsOf({
    needsInvoice,
    billingRazonSocial,
    billingRfc,
    billingRegimenFiscal,
    billingUsoCfdi,
  });

  return (
    <div className="flex flex-col gap-3">
      <FormCheckbox
        control={billingControl}
        name="needsInvoice"
        label="Requiere facturación"
      />

      {needsInvoice && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              control={billingControl}
              name="billingRazonSocial"
              label="Razón social"
            />
            {/* El RFC se guarda en mayúsculas al enviar (build-*-input);
                aquí se escribe tal cual. */}
            <FormField control={billingControl} name="billingRfc" label="RFC" />
            <FormSelect
              control={billingControl}
              name="billingRegimenFiscal"
              label="Régimen fiscal"
              options={REGIMENES_FISCALES.map((r) => ({ value: r, label: r }))}
            />
            <FormSelect
              control={billingControl}
              name="billingUsoCfdi"
              label="Uso de CFDI"
              options={USOS_CFDI.map((u) => ({ value: u, label: u }))}
            />
          </div>
          {/* Aviso de faltantes: informa, NO bloquea guardar (los datos
              se pueden completar después editando el pedido). */}
          {missingFields.length > 0 && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
              Faltan datos fiscales: {billingMissingLabels(missingFields)}.
              Puedes guardar así y completarlos después editando el pedido.
            </p>
          )}
        </>
      )}
    </div>
  );
}

// BillingDataSummaryProps = propiedades del resumen de datos fiscales.
interface BillingDataSummaryProps {
  // billing = datos fiscales a mostrar (valores del formulario en la
  // revisión, u Order en detalle/recibo; con billingMissingFields del
  // backend si viene).
  billing: BillingValuesLike;
}

// BillingDataSummary = Resumen de Datos fiscales (solo lectura): lo que
// hay capturado y, si needsInvoice, qué falta. Lo usan la revisión de
// crear/editar, el detalle y el recibo para nombrar lo mismo.
export const BillingDataSummary = ({ billing }: BillingDataSummaryProps) => {
  if (!billing.needsInvoice) return null;
  const missingFields = billingMissingFieldsOf(billing);
  return (
    <span className="flex flex-col gap-0.5">
      <span>
        Facturación:{" "}
        <strong>
          {billing.billingRazonSocial?.trim() || "sin razón social"}
        </strong>
        {billing.billingRfc?.trim()
          ? ` (RFC ${billing.billingRfc.trim()})`
          : ""}
      </span>
      {billing.billingRegimenFiscal?.trim() && (
        <span>Régimen fiscal: {billing.billingRegimenFiscal}</span>
      )}
      {billing.billingUsoCfdi?.trim() && (
        <span>Uso de CFDI: {billing.billingUsoCfdi}</span>
      )}
      {billing.billingPostalCode?.trim() && (
        <span>Código postal: {billing.billingPostalCode}</span>
      )}
      {billing.billingEmail?.trim() && (
        <span>Correo para la factura: {billing.billingEmail}</span>
      )}
      {missingFields.length > 0 && (
        <span className="font-medium text-amber-700 dark:text-amber-300">
          Faltan datos fiscales: {billingMissingLabels(missingFields)} (se
          pueden completar editando el pedido).
        </span>
      )}
    </span>
  );
};
