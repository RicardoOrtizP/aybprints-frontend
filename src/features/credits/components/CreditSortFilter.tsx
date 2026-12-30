// SORT_OPTIONS = opcionesDeOrden: los dos campos del Select, en el

import {
  Input,
  TextField,
  Select,
  ListBox,
  Button,
  Label,
} from "@heroui/react";
import { CREDIT_SORT_LABELS, type CreditSortBy } from "../types";
import {
  applyFrom,
  applySortBy,
  applyTo,
  clearDates,
  hasDates,
  toggleSortOrder,
  type CreditsSortState,
} from "../sort-filters";

// orden en que se muestran (fecha primero, es el default).
const SORT_OPTIONS: CreditSortBy[] = ["createdAt", "customerName"];

export interface CreditsSortFiltersProps {
  // value = valor: el estado actual (campo, dirección y fechas).
  value: CreditsSortState;
  // onChange = alCambiar: recibe el estado nuevo completo; la página
  // lo guarda y resetea la página a 1.
  onChange: (next: CreditsSortState) => void;
}

export const CreditsSortFilters = ({
  value,
  onChange,
}: CreditsSortFiltersProps) => {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Select.Root
        aria-label="Ordenar por"
        placeholder="Ordenar por"
        selectedKey={value.sortBy}
        onSelectionChange={(key) => {
          if (key) onChange(applySortBy(value, key as CreditSortBy));
        }}
        className="w-56"
      >
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {SORT_OPTIONS.map((option) => (
              <ListBox.Item
                key={option}
                id={option}
                textValue={CREDIT_SORT_LABELS[option]}
              >
                {CREDIT_SORT_LABELS[option]}
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select.Root>

      {/* Dirección actual: ↑ Asc (A→Z / más viejo primero) o
          ↓ Desc (Z→A / más nuevo primero). Al tocarlo se alterna. */}
      <Button
        variant="secondary"
        aria-label={
          value.sortOrder === "ASC"
            ? "Orden ascendente, tocar para descendente"
            : "Orden descendente, tocar para ascendente"
        }
        onPress={() => onChange(toggleSortOrder(value))}
      >
        {value.sortOrder === "ASC" ? "↑ Asc" : "↓ Desc"}
      </Button>

      <TextField
        name="from"
        value={value.from}
        onChange={(from) => onChange(applyFrom(value, from))}
        className="flex w-44 flex-col gap-1.5"
      >
        <Label>Desde</Label>
        <Input type="date" />
      </TextField>
      <TextField
        name="to"
        value={value.to}
        onChange={(to) => onChange(applyTo(value, to))}
        className="flex w-44 flex-col gap-1.5"
      >
        <Label>Hasta</Label>
        <Input type="date" />
      </TextField>

      {hasDates(value) && (
        <Button variant="secondary" onPress={() => onChange(clearDates(value))}>
          Limpiar fechas
        </Button>
      )}
    </div>
  );
};
