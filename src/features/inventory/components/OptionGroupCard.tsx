// ---------------------------------------------------------------------------
// OptionGroupCard = tarjeta de un grupo de opciones: nombre, tipo,
// obligatorio, sus opciones (etiqueta + aumento $) y quitar grupo.
// Las opciones son un useFieldArray anidado: por eso vive en su propio
// componente (cada grupo tiene su propio arreglo de opciones).

import { Button } from "@heroui/react";
import { Plus, X } from "lucide-react";
import {
  FormCheckbox,
  FormField,
  FormSelect,
} from "../../../components/ui/FormField";
import {
  OPTION_GROUP_TYPE_LABELS,
  OPTION_GROUP_TYPES,
  type ProductFormValues,
} from "../types";
import { useFieldArray, type Control } from "react-hook-form";

// ---------------------------------------------------------------------------
export const OptionGroupCard = ({
  control,
  index,
  isDisabled,
  groupOptionsError,
  onRemove,
}: {
  control: Control<ProductFormValues>;
  index: number;
  isDisabled: boolean;
  groupOptionsError?: string;
  onRemove: () => void;
}) => {
  const {
    fields: optionFields,
    append: appendOption,
    remove: removeOption,
  } = useFieldArray({ control, name: `optionGroups.${index}.options` });

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
      <FormField
        control={control}
        name={`optionGroups.${index}.name`}
        label="Nombre del grupo"
        placeholder="Técnica de impresión"
        isRequired
      />
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-44 flex-1">
          <FormSelect
            control={control}
            name={`optionGroups.${index}.type`}
            label="Tipo"
            options={OPTION_GROUP_TYPES.map((t) => ({
              value: t,
              label: OPTION_GROUP_TYPE_LABELS[t],
            }))}
            isRequired
          />
        </div>
        <FormCheckbox
          control={control}
          name={`optionGroups.${index}.required`}
          label="Obligatorio"
        />
        <Button
          type="button"
          variant="ghost"
          onPress={onRemove}
          isDisabled={isDisabled}
        >
          <X size={16} /> Quitar grupo
        </Button>
      </div>
      {optionFields.map((option, optionIndex) => (
        <div key={option.id} className="flex flex-wrap items-end gap-2">
          <div className="min-w-40 flex-1">
            <FormField
              control={control}
              name={`optionGroups.${index}.options.${optionIndex}.label`}
              label={optionIndex === 0 ? "Opción" : ""}
              placeholder="DTF"
              isRequired
            />
          </div>
          <div className="w-32">
            <FormField
              control={control}
              name={`optionGroups.${index}.options.${optionIndex}.deltaPesos`}
              type="number"
              label={optionIndex === 0 ? "Aumento ($)" : ""}
              min={0}
              step={0.01}
              decimals={2}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            aria-label={`Quitar opción ${optionIndex + 1}`}
            onPress={() => removeOption(optionIndex)}
            isDisabled={isDisabled || optionFields.length <= 1}
          >
            <X size={16} />
          </Button>
        </div>
      ))}
      {groupOptionsError && (
        <p role="alert" className="text-xs text-danger">
          {groupOptionsError}
        </p>
      )}
      <Button
        type="button"
        variant="secondary"
        onPress={() => appendOption({ label: "", deltaPesos: 0 })}
        isDisabled={isDisabled}
      >
        <Plus size={16} /> Agregar opción
      </Button>
    </div>
  );
};
