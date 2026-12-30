// ---------------------------------------------------------------------------
// CustomerSection = Sección de Cliente (formulario de nueva orden).
// Teléfono + nombre + fecha de entrega + medio de referencia.
// La búsqueda por teléfono vive en el formulario (lookupPhone); aquí solo
// se muestran el banner "cliente encontrado" o el aviso de "cliente nuevo".
// ---------------------------------------------------------------------------

import { Controller, type Control, type FieldErrors } from "react-hook-form";
import type { NewOrderFormValues } from "../schemas";
import { REFERENCE_SOURCE_LABELS, type Customer } from "../types";
import {
  Button,
  Card,
  FieldError,
  Input,
  Label,
  TextField,
} from "@heroui/react";
import { FormField, FormSelect } from "../../../components/ui/FormField";

// PhoneState - estado de la búsqueda por telefono
export type PhoneState = "idle" | "checking" | "found" | "new";

interface Props {
  control: Control<NewOrderFormValues>; // control de react-hook-form
  errors: FieldErrors<NewOrderFormValues>; // errors, errores de validacion
  phoneState: PhoneState;
  foundCustomer: Customer | null; // cliente encontrado por telefono
  onLookupPhone: (phone: string) => void; // al salir del campo de telefono inicia la busqueda
  onUseFoundCustomer: () => void; // botón "Usar datos": autocompleta el nombre
}

export const CustomerSection = ({
  control,
  errors,
  phoneState,
  foundCustomer,
  onLookupPhone,
  onUseFoundCustomer,
}: Props) => (
  <div className="border rounded-xl dark:bg-zinc-900/50 dark:border-zinc-900">
    <div className="text-[18px] px-6 pt-5 font-semibold">Cliente</div>
    <div className="flex flex-col gap-3 px-6 pb-6">
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField
          control={control}
          name="phone"
          label="Teléfono"
          type="tel"
          placeholder="5512345678"
          isRequired
          onBlur={(value) => onLookupPhone(String(value ?? ""))}
        />

        <FormField
          control={control}
          name="name"
          label="Nombre del cliente"
          placeholder="Nombre completo"
          isRequired
        />
      </div>
      {phoneState === "checking" && (
        <p className="text-sm text-slate-500">Buscando cliente...</p>
      )}
      {/*Si el telefono ya existe, opcion de usar los datos guardados */}
      {phoneState === "found" && foundCustomer && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-green-300 dark:border-green-400 bg-green-50 dark:bg-green-400/30 p-3 text-sm text-zinc-900 dark:text-slate-300">
          <span>
            Cliente encontrado: <strong>{foundCustomer.name}</strong> (
            {foundCustomer.phone})
          </span>
          <Button size="sm" variant="secondary" onPress={onUseFoundCustomer}>
            Usar datos
          </Button>
        </div>
      )}
      {/* Si no existe se crea con la orden (no se bloquea el formulario) */}
      {phoneState === "new" && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          Cliente nuevo: se registrará con la orden.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Controller
          name="expectedDeliveryDate"
          control={control}
          render={({ field, fieldState }) => (
            <TextField
              name="expectedDeliveryDate"
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              isInvalid={!!fieldState.error}
              isRequired
              type="date"
              fullWidth
              className="flex flex-col gap-1.5"
            >
              <Label className="text-muted">Fecha de entrega prevista</Label>
              <Input ref={field.ref} className="full-width" />
              <FieldError>{fieldState.error?.message}</FieldError>
            </TextField>
          )}
        />
        <FormSelect
          control={control}
          name="referenceSource"
          label="¿Por qué medio proporcionó la referencia o diseño?"
          options={Object.entries(REFERENCE_SOURCE_LABELS).map(
            ([value, label]) => ({ value, label }),
          )}
        />
      </div>
    </div>
  </div>
);
