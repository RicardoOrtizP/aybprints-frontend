// ---------------------------------------------------------------------------
// AttributeEditor = editor de un atributo de variante: su nombre
// (editable y libre: Color, Talla, Tamaño, Capacidad, Material, Papel,
// Acabado...), sus valores elegibles como chips (sugeridos según el
// nombre + los que el usuario agregue), un campo para agregar un valor
// propio y un botón para quitar el atributo.
// - Renombrar cambia la clave en las variantes que ya existen (o la
//   quita si el nombre nuevo quedó vacío). Los valores elegibles no se
//   pierden: viven en attributeValues, paralelo a attributeNames por
//   posición, no por nombre.
// - Quitar el atributo borra su clave de las variantes; si dos
//   variantes quedan iguales, se combinan sumando su existencia
//   (mergeDuplicateVariants), para no perder piezas.

import { Button, FieldError, Input, Label, TextField } from "@heroui/react";
import { Plus, X } from "lucide-react";
import {
  FormCheckbox,
  FormField,
  FormSelect,
} from "../../../components/ui/FormField";
import {
  mergeDuplicateVariants,
  OPTION_GROUP_TYPE_LABELS,
  OPTION_GROUP_TYPES,
  suggestedAttributeValues,
  type ProductFormValues,
} from "../types";
import {
  Controller,
  useFieldArray,
  useWatch,
  type Control,
  type UseFormGetValues,
  type UseFormSetValue,
} from "react-hook-form";
import { useState } from "react";

export const AttributeEditor = ({
  control,
  index,
  setValue,
  getValues,
}: {
  control: Control<ProductFormValues>;
  index: number;
  setValue: UseFormSetValue<ProductFormValues>;
  getValues: UseFormGetValues<ProductFormValues>;
}) => {
  const [customValue, setCustomValue] = useState("");
  const names = useWatch({ control, name: "attributeNames" });
  const values = useWatch({ control, name: "attributeValues" });
  const name = names[index] ?? "";
  const selected = values[index] ?? [];

  // renameAttribute = renombrar el atributo: cambia el nombre y
  // renombra la clave en las variantes que ya existen (o la quita si
  // el nombre nuevo quedó vacío). Los valores elegibles no se pierden:
  // viven en attributeValues, paralelo a attributeNames por posición,
  // no por nombre.
  const renameAttribute = (newName: string) => {
    const oldName = getValues("attributeNames")[index];
    const nextNames = [...names];
    nextNames[index] = newName;
    setValue("attributeNames", nextNames, { shouldValidate: true });
    if (oldName && oldName !== newName) {
      const trimmed = newName.trim();
      const nextVariants = getValues("variants").map((v) => {
        if (!(oldName in v.attributes)) return v;
        const { [oldName]: removed, ...rest } = v.attributes;
        return {
          ...v,
          attributes: trimmed ? { ...rest, [trimmed]: removed } : rest,
        };
      });
      setValue("variants", nextVariants, { shouldValidate: true });
    }
  };

  // removeAttribute = quitar el atributo: borra su nombre y sus
  // valores, y quita su clave de las variantes. Si dos variantes
  // quedan iguales, se combinan sumando su existencia.
  const removeAttribute = () => {
    const oldName = getValues("attributeNames")[index];
    const nextNames = names.filter((_, i) => i !== index);
    const nextValues = values.filter((_, i) => i !== index);
    setValue("attributeNames", nextNames, { shouldValidate: true });
    setValue("attributeValues", nextValues, { shouldValidate: true });
    if (oldName) {
      const nextVariants = mergeDuplicateVariants(
        getValues("variants").map((v) => {
          const { [oldName]: removed, ...rest } = v.attributes;
          return { ...v, attributes: rest };
        }),
      );
      setValue("variants", nextVariants, { shouldValidate: true });
    }
  };

  // toggleValue = prender/apagar un valor elegible (chip).
  const toggleValue = (value: string) => {
    const current = values[index] ?? [];
    const nextValues = [...values];
    nextValues[index] = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    setValue("attributeValues", nextValues, { shouldValidate: false });
  };

  // addCustomValue = agregar un valor propio a los elegibles (y dejarlo
  // seleccionado, como hacen los chips sugeridos al prenderlos).
  const addCustomValue = () => {
    const value = customValue.trim();
    if (!value) return;
    const current = values[index] ?? [];
    if (!current.includes(value)) {
      const nextValues = [...values];
      nextValues[index] = [...current, value];
      setValue("attributeValues", nextValues, { shouldValidate: false });
    }
    setCustomValue("");
  };

  // Valores que se muestran como chips: los sugeridos por el nombre
  // del atributo + los que ya están elegidos (incluye los propios).
  const suggested = suggestedAttributeValues(name);
  const shownValues = [
    ...suggested,
    ...selected.filter((v) => !suggested.includes(v)),
  ];

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
      <div className="flex items-end gap-2">
        <Controller
          control={control}
          name={`attributeNames.${index}`}
          render={({ field, fieldState }) => (
            <TextField
              name={field.name}
              value={field.value ?? ""}
              onChange={(value) => renameAttribute(value)}
              onBlur={field.onBlur}
              isInvalid={!!fieldState.error}
              fullWidth
              className="flex flex-1 flex-col gap-1.5"
            >
              <Label className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                {`Atributo ${index + 1}`}
              </Label>
              <Input
                placeholder={
                  index === 0 ? "Color" : "Talla, Tamaño, Capacidad…"
                }
              />
              <FieldError>{fieldState.error?.message}</FieldError>
            </TextField>
          )}
        />
        <Button
          type="button"
          variant="ghost"
          aria-label={`Quitar atributo ${name.trim() || `Atributo ${index + 1}`}`}
          onPress={removeAttribute}
        >
          <X size={16} />
        </Button>
      </div>
      {name.trim() !== "" && (
        <>
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={`Valores de ${name}`}
          >
            {shownValues.map((value) => {
              const on = selected.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleValue(value)}
                  className={
                    on
                      ? "rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white"
                      : "rounded-full border border-slate-300 px-3 py-1 text-xs dark:border-slate-700"
                  }
                >
                  {value}
                </button>
              );
            })}
          </div>
          <div className="flex gap-2">
            <TextField
              name={`custom-value-${index}`}
              value={customValue}
              onChange={setCustomValue}
              aria-label="Otro valor"
              className="flex flex-1 flex-col gap-1"
            >
              <Input placeholder="Otro valor…" />
            </TextField>
            <Button type="button" variant="secondary" onPress={addCustomValue}>
              Agregar valor
            </Button>
          </div>
        </>
      )}
    </div>
  );
};
